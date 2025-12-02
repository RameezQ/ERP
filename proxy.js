import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";

export async function proxy(request) {
  const { pathname } = request.nextUrl;

  console.log(`[Middleware] Processing path: ${pathname}`);

  // Public routes that don't require auth
  const PUBLIC_ROUTES = [
    "/login",
    "/about",
    "/contact",
    "/register",
    "/forgetPassword",
    "/employeeform",
  ];

  // Check if this is a public route
  const isPublicRoute = PUBLIC_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );

  // Allow public routes without token check
  if (isPublicRoute) {
    console.log(`[Middleware] Public route accessed: ${pathname}`);
    return NextResponse.next();
  }

  // Allow API routes without auth check (you might want to protect some API routes)
  if (pathname.startsWith("/api")) {
    return NextResponse.next();
  }

  // For all other routes, check for valid token
  try {
    // Get auth token with secure options
    const token = await getToken({
      req: request,
      secret: process.env.NEXTAUTH_SECRET,
      secureCookie: process.env.NODE_ENV === "production",
    });

    // Check token validity - if expired, has error flag, or missing required fields
    if (!token || !token.email || token.expired || token.error) {
      // Create a redirect response
      const response = NextResponse.redirect(new URL("/login", request.url));

      // Add cache control headers to prevent browser caching
      response.headers.set(
        "Cache-Control",
        "no-store, no-cache, must-revalidate, proxy-revalidate"
      );
      response.headers.set("Pragma", "no-cache");
      response.headers.set("Expires", "0");

      return response;
    }

    // Check token age - force logout if token is older than 24 hours
    if (token.createdAt) {
      const tokenAge = (Date.now() - token.createdAt) / 1000; // in seconds
      const maxAge = 24 * 60 * 60; // 24 hours in seconds

      if (tokenAge > maxAge) {
        // console.log(`[Middleware] Token expired for user: ${token.email}`);

        const response = NextResponse.redirect(new URL("/login", request.url));
        response.headers.set(
          "Cache-Control",
          "no-store, no-cache, must-revalidate, proxy-revalidate"
        );

        return response;
      }
    }

    const selectedCompanyIdsHeader = request.headers.get(
      "x-selected-company-ids"
    );

    if (selectedCompanyIdsHeader) {
      const requestHeaders = new Headers(request.headers);

      return NextResponse.next({
        request: {
          headers: requestHeaders,
        },
      });
    }

    return NextResponse.next();
  } catch (error) {
    console.error("[Middleware] Error processing auth token:", error);

    // Always redirect to login on error
    return NextResponse.redirect(new URL("/login", request.url));
  }
}

export const config = {
  matcher: [
    // Protected routes that require authentication
    "/dashboard",
    "/dashboard/:path*",
    "/(main)/:path*", // Protect all routes in the (main) group

    // Match specific protected paths - use simpler patterns instead of complex regex
    "/hr/:path*",
    "/admin/:path*",
    "/settings/:path*",
    "/company/:path*",
    "/reports/:path*",
    "/profile/:path*",
    "/:path((?!_next|static|public|api|login|register|forgetPassword|about|contact).)*",
  ],
};
