// src/lib/config/env.js - Simplified environment configuration
const requiredEnvVars = {
  // Database
  MONGODB_URI: "Database connection string",

  // Authentication
  NEXTAUTH_URL: "Base URL for NextAuth",
  NEXTAUTH_SECRET: "Secret for NextAuth JWT signing",

  // Public API configurations
  SMARTIN_API_BASE_URL: "SmartIn API base URL",
};

const optionalEnvVars = {
  SMARTIN_API_KEY: "SmartIn API key",
  SMARTIN_SECURITY_TOKEN: "SmartIn security token",
  NODE_ENV: "Node environment",
  DEBUG_MODE: "Debug mode flag",
};

/**
 * Validates environment variables
 * @param {boolean} throwOnMissing - Whether to throw error on missing required vars
 * @param {boolean} silent - Whether to silence console output
 * @returns {object} Validation result
 */
export function validateEnvironment(throwOnMissing = true, silent = true) {
  // Skip validation if DISABLE_ENV_VALIDATION is set
  if (process.env.DISABLE_ENV_VALIDATION === "true") {
    return {
      isValid: true,
      missing: [],
      warnings: [],
      present: Object.keys(process.env),
    };
  }

  const missing = [];
  const present = {};
  const warnings = [];

  // Check required variables
  Object.entries(requiredEnvVars).forEach(([key, description]) => {
    if (!process.env[key]) {
      missing.push({ key, description });
    } else {
      present[key] = process.env[key];
    }
  });

  // Check optional variables
  Object.entries(optionalEnvVars).forEach(([key, description]) => {
    if (!process.env[key]) {
      warnings.push({ key, description });
    } else {
      present[key] = process.env[key];
    }
  });

  const result = {
    isValid: missing.length === 0,
    missing,
    warnings,
    present: Object.keys(present),
  };

  // Only log on server startup, not on every request
  if (
    !silent &&
    !global.hasLoggedValidation &&
    process.env.DISABLE_ENV_VALIDATION !== "true"
  ) {
    if (result.isValid) {
      console.log("✅ Environment validation passed");
      if (warnings.length > 0) {
        console.warn("⚠️  Optional environment variables missing:");
        warnings.forEach(({ key, description }) => {
          console.warn(`   - ${key}: ${description}`);
        });
      }
      global.hasLoggedValidation = true;
    } else {
      console.error("❌ Environment validation failed");
      console.error("Missing required variables:");
      missing.forEach(({ key, description }) => {
        console.error(`   - ${key}: ${description}`);
      });
    }
  }

  // Only throw if specifically requested and there are missing variables
  if (throwOnMissing && missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing
        .map((m) => m.key)
        .join(", ")}`
    );
  }

  return result;
}

/**
 * Get environment configuration with defaults
 */
export const config = {
  database: {
    uri: process.env.MONGODB_URI,
  },
  auth: {
    url: process.env.NEXTAUTH_URL,
    secret: process.env.NEXTAUTH_SECRET,
  },
  smartin: {
    baseUrl: process.env.SMARTIN_API_BASE_URL,
    apiKey: process.env.SMARTIN_API_KEY,
    securityToken: process.env.SMARTIN_SECURITY_TOKEN,
    operatorTypeId: process.env.SMARTIN_OPERATOR_TYPE_ID,
    firmId: process.env.SMARTIN_FIRM_ID,
  },
  app: {
    env: process.env.NODE_ENV || "development",
    url: process.env.APP_URL || "http://localhost:3000",
    debugMode: process.env.DEBUG_MODE === "true",
    region: process.env.S3_REGION,
    bucketName: process.env.S3_BUCKET,
    accessKey: process.env.S3_A_ID,
    secretKey: process.env.S3_ACCESSKEY,
  },
};

// Run validation once on module load (server-side only)
if (
  typeof window === "undefined" &&
  process.env.DISABLE_ENV_VALIDATION !== "true"
) {
  // Determine if validation should throw errors
  const isBuild =
    process.env.npm_lifecycle_event === "build" ||
    process.env.NEXT_PHASE === "phase-production-build";
  const isProduction = process.env.NODE_ENV === "production";

  // Only throw errors in production runtime (not during build)
  validateEnvironment(isProduction && !isBuild, false);
}
