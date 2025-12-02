import { dbConnect } from "@/lib/dbConnect";
import { NextResponse } from "next/server";

// Cache database connection state to avoid excessive connection checks
let dbState = {
  isConnected: false,
  lastChecked: 0,
  error: null,
};

// Don't check database more than once every 80 seconds
const DB_CHECK_INTERVAL = 80000; // 80 seconds

export async function GET() {
  try {
    const now = Date.now();
    const headers = {
      "Cache-Control": "no-cache, no-store, must-revalidate",
      Pragma: "no-cache",
      Expires: "0",
    };

    // Skip database check if we've checked recently
    if (dbState.isConnected && now - dbState.lastChecked < DB_CHECK_INTERVAL) {
      return NextResponse.json(
        {
          status: "healthy",
          database: "connected",
          timestamp: new Date().toISOString(),
          cached: true,
        },
        { status: 200, headers }
      );
    }

    // Test database connection with reasonable timeout
    const dbPromise = dbConnect();
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error("Database connection timeout")), 15000)
    );

    await Promise.race([dbPromise, timeoutPromise]);

    // Update database state cache
    dbState = {
      isConnected: true,
      lastChecked: now,
      error: null,
    };

    return NextResponse.json(
      {
        status: "healthy",
        database: "connected",
        timestamp: new Date().toISOString(),
        cached: false,
      },
      { status: 200, headers }
    );
  } catch (error) {
    // Only log errors in development environment
    if (process.env.NODE_ENV === "development") {
      console.error("Health check failed:", error);
    }

    // Determine the appropriate error message and status code
    let errorMessage = "Database connection failed";
    let statusCode = 503;

    if (error.message === "Database connection timeout") {
      errorMessage = "Database connection timeout";
      statusCode = 504;
    } else if (error.code === "ETIMEOUT") {
      errorMessage = "Network timeout";
      statusCode = 504;
    } else if (error.name === "MongoNetworkError") {
      errorMessage = "Database network error";
      statusCode = 503;
    }

    // Update database state cache
    dbState = {
      isConnected: false,
      lastChecked: Date.now(),
      error: errorMessage,
    };

    const headers = {
      "Cache-Control": "no-cache, no-store, must-revalidate",
      Pragma: "no-cache",
      Expires: "0",
    };

    return NextResponse.json(
      {
        status: "unhealthy",
        database: "disconnected",
        error: errorMessage,
        timestamp: new Date().toISOString(),
      },
      { status: statusCode, headers }
    );
  }
}
