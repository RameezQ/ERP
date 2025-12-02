// auth.js
import NextAuth from "next-auth";
import { MongoDBAdapter } from "@auth/mongodb-adapter";
import clientPromise from "@/lib/mongodb";
import Credentials from "next-auth/providers/credentials";
import User from "@/models/User";
import Company from "@/models/Company";
// THE PERMANENT FIX: Use a named import with curly braces.
import { dbConnect } from "@/lib/dbConnect";

// Lightweight logger: no-op in production, verbose in development.
const logger = {
  debug: (...args) => {
    if (process.env.NODE_ENV === "development") console.debug(...args);
  },
  info: (...args) => {
    if (process.env.NODE_ENV === "development") console.info(...args);
  },
  warn: (...args) => {
    if (process.env.NODE_ENV === "development") console.warn(...args);
  },
  error: (...args) => {
    if (process.env.NODE_ENV === "development") console.error(...args);
  },
};

export const authOptions = {
  adapter: MongoDBAdapter(clientPromise),
  session: {
    strategy: "jwt",
    maxAge: 24 * 60 * 60, // 24 hours
    updateAge: 60 * 60, // Update session every hour
  },
  providers: [
    Credentials({
      name: "Credentials",
      async authorize(credentials) {
        logger.debug &&
          logger.debug(`[AUTH] Authorize attempt for: ${credentials.email}`);

        if (!credentials?.email || !credentials?.password) {
          logger.error &&
            logger.error("[AUTH_ERROR] Missing email or password.");
          throw new Error("Email and password are required.");
        }

        try {
          const connectionPromise = dbConnect();
          const timeoutPromise = new Promise((_, reject) =>
            setTimeout(
              () => reject(new Error("Database connection timeout")),
              10000
            )
          );

          await Promise.race([connectionPromise, timeoutPromise]);
          logger.debug &&
            logger.debug("[AUTH] Database connection successful.");

          // Add timeout for database query
          const userQueryPromise = User.findOne({
            email: credentials.email,
          })
            .select("+password")
            .populate("company", "companyName"); // ← Populate company data

          const queryTimeoutPromise = new Promise((_, reject) =>
            setTimeout(() => reject(new Error("Database query timeout")), 8000)
          );

          const user = await Promise.race([
            userQueryPromise,
            queryTimeoutPromise,
          ]);

          if (!user) {
            logger.error &&
              logger.error(
                `[AUTH_ERROR] User not found for email: ${credentials.email}`
              );
            throw new Error("Invalid email or password.");
          }
          logger.debug &&
            logger.debug(
              `[AUTH] User found: ${user.name} (Role: ${user.role})`
            );

          const isPasswordCorrect = await user.comparePassword(
            credentials.password
          );

          if (!isPasswordCorrect) {
            logger.error &&
              logger.error(
                `[AUTH_ERROR] Invalid password for user: ${credentials.email}`
              );
            throw new Error("Invalid email or password.");
          }

          logger.debug &&
            logger.debug(
              `[AUTH_SUCCESS] ✅ Authentication successful for ${credentials.email}`
            );
          return {
            id: user._id.toString(),
            name: user.name || user.fullName || user.firstName || "",
            email: user.email,
            role: user.role,
            company: user.company?._id,
            companyName: user.company?.companyName,
            isSystem: user.isSystem || false,
          };
        } catch (error) {
          logger.error &&
            logger.error(
              "[AUTH_FATAL] A fatal error occurred during authorization:",
              error
            );

          // Return specific error messages for different scenarios
          if (error.message === "Invalid email or password.") {
            throw new Error("Invalid email or password.");
          } else if (
            error.message === "Database connection timeout" ||
            error.message === "Database query timeout"
          ) {
            throw new Error(
              "Service temporarily unavailable. Please try again in a moment."
            );
          } else if (
            error.code === "ETIMEOUT" ||
            error.syscall === "queryTxt"
          ) {
            throw new Error(
              "Network connection issue. Please check your internet and try again."
            );
          } else if (
            error.name === "MongoNetworkError" ||
            error.name === "MongoTimeoutError"
          ) {
            throw new Error(
              "Database service unavailable. Please try again later."
            );
          } else if (error.name === "ValidationError") {
            throw new Error("Invalid user data. Please contact support.");
          } else if (error.name === "MongoServerError") {
            throw new Error(
              "Database error. Please try again or contact support."
            );
          } else {
            throw new Error(
              "Login service temporarily unavailable. Please try again later."
            );
          }
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, account, trigger, session }) {
      try {
        // Only log in development mode
        if (process.env.NODE_ENV === "development") {
          logger.debug &&
            logger.debug(
              `[JWT] Processing token for session. Trigger: ${trigger}`
            );
        }

        // Handle session update trigger - refetch user data from database
        if (trigger === "update") {
          logger.debug &&
            logger.debug(
              `[JWT] Session update triggered, refetching user data`
            );

          try {
            await dbConnect();
            const User = require("./src/models/User").default;
            const Company = require("./src/models/Company").default;

            const updatedUser = await User.findById(token.id)
              .populate("company", "companyName email logo brandColor")
              .lean();

            if (updatedUser) {
              // Update company information in token
              if (updatedUser.company) {
                if (typeof updatedUser.company === "string") {
                  token.company = updatedUser.company;
                } else if (updatedUser.company._id) {
                  token.company = updatedUser.company._id.toString();
                  token.companyName = updatedUser.company.companyName;
                }
              }

              // Update other user fields that might have changed
              token.name =
                updatedUser.name ||
                updatedUser.fullName ||
                updatedUser.firstName ||
                "";
              token.role = updatedUser.role;
              token.isSystem = updatedUser.isSystem || false;

              logger.debug &&
                logger.debug(
                  `[JWT] Updated token with new company: ${token.companyName}`
                );
            }
          } catch (error) {
            logger.error &&
              logger.error("[JWT_ERROR] Failed to update user data:", error);
          }
        }

        if (user) {
          // Initial sign in - set all user data
          token.id = user.id;
          token.email = user.email;
          token.name = user.name || user.fullName || user.firstName || "";
          token.role = user.role;

          // Normalize company id whether `user.company` is:
          // - a populated object (with _id and companyName),
          // - an ObjectId, or
          // - a string
          let companyId = undefined;
          try {
            if (user.company) {
              if (typeof user.company === "string") {
                companyId = user.company;
              } else if (user.company._id) {
                companyId = user.company._id.toString();
              } else if (typeof user.company.toString === "function") {
                companyId = user.company.toString();
              }
            }
          } catch (e) {
            // Fallback: leave companyId undefined
            companyId = undefined;
          }

          token.company = companyId; // keep the field name `company` as you requested

          // Company name may come from authorize() as `user.companyName` (preferred)
          // or from a populated `user.company.companyName`.
          token.companyName =
            user.companyName ||
            (user.company && user.company.companyName) ||
            undefined;

          token.isSystem = user.isSystem || false;

          // Add timestamp for token creation to enable forced expiry
          token.createdAt = Date.now();
          token.sessionValid = true; // Explicitly mark the token as valid
        }
        // Special handling for sign out
        if (trigger === "signOut") {
          logger.debug &&
            logger.debug(`[JWT] Token invalidated due to sign out`);
          // Invalidate the token completely
          return {
            expired: true,
            sessionValid: false,
          };
        }

        // Check for token expiration (24 hours) even if the cookie hasn't expired
        // This provides an additional layer of security
        if (token?.createdAt) {
          const tokenAge = (Date.now() - token.createdAt) / 1000; // in seconds
          const maxAge = 24 * 60 * 60; // 24 hours in seconds

          if (tokenAge > maxAge) {
            logger.debug &&
              logger.debug(`[JWT] Token expired for user: ${token.email}`);
            // Return an invalid token that will fail validation
            return {
              ...token,
              expired: true,
              sessionValid: false,
            };
          }
        }

        return token;
      } catch (error) {
        // Always log errors, but with different verbosity based on environment
        if (process.env.NODE_ENV === "development") {
          logger.error &&
            logger.error("[JWT_ERROR] Error in JWT callback:", error);
        } else {
          logger.error &&
            logger.error("[JWT_ERROR] JWT callback error occurred");
        }
        return { error: "TokenError", sessionValid: false };
      }
    },
    session({ session, token }) {
      try {
        // Only log in development mode
        if (process.env.NODE_ENV === "development") {
          logger.debug &&
            logger.debug("[SESSION] Processing session from token");
        }

        // Check if token has been invalidated or expired
        if (token.expired || token.error || token.sessionValid === false) {
          if (process.env.NODE_ENV === "development") {
            logger.debug &&
              logger.debug(
                "[SESSION] Invalid or expired token detected, destroying session"
              );
          }
          return null; // This will destroy the session
        }

        if (session.user) {
          session.user.id = token.id;
          session.user.email = token.email;
          session.user.name =
            token.name || user.fullName || user.firstName || "";
          session.user.role = token.role;
          session.user.company = token.company;
          session.user.companyName = token.companyName;
          session.user.isSystem = token.isSystem || false;
          session.user.sessionCreatedAt = token.createdAt;
          session.user.sessionValid = token.sessionValid; // Add session validity flag
        }

        // Only log in development mode
        if (process.env.NODE_ENV === "development") {
          logger.debug &&
            logger.debug(
              `[SESSION] Valid session created/updated for ${session.user?.email}`
            );
        }
        return session;
      } catch (error) {
        // Always log errors, but with different verbosity based on environment
        if (process.env.NODE_ENV === "development") {
          logger.error &&
            logger.error("[SESSION_ERROR] Error in session callback:", error);
        } else {
          logger.error &&
            logger.error("[SESSION_ERROR] Session callback error occurred");
        }
        // Return null to destroy the session on error
        return null;
      }
    },
  },
  pages: {
    signIn: "/login",
    signOut: "/login", // Redirect to /login after logout
    error: "/login", // Redirect to login on error
  },
  events: {
    signOut: async ({ token, session }) => {
      logger.debug && logger.debug("[AUTH_EVENT] User signing out");
      // Force token invalidation
      if (token) {
        token.sessionValid = false;
        token.expired = true;
      }
      // Clear cookies by setting them to expire
      if (typeof window !== "undefined") {
        document.cookie =
          "next-auth.session-token=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
        document.cookie =
          "next-auth.csrf-token=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
        document.cookie =
          "next-auth.callback-url=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
      }
    },
    session: ({ token, session }) => {
      // This event is triggered when a session is accessed
      if (
        !token ||
        token.expired ||
        token.error ||
        token.sessionValid === false
      ) {
        logger.debug && logger.debug("[AUTH_EVENT] Invalid session detected");
        return false; // Indicate session is invalid
      }
      return true;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
  debug: process.env.NODE_ENV !== "production",
};

export const { handlers, signIn, signOut, auth } = NextAuth(authOptions);
