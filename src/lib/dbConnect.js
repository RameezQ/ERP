// src/lib/dbConnect.js - Enhanced database connection following GMS patterns
import mongoose from "mongoose";
import { config } from "./config/env.js";

const MONGODB_URI = config.database.uri;

if (!MONGODB_URI) {
  if (process.env.NODE_ENV === "production") {
    console.error("❌ MONGODB_URI is required in production");
    throw new Error(
      "MONGODB_URI environment variable is required in production"
    );
  } else if (process.env.NODE_ENV === "development") {
    console.warn("⚠️  MONGODB_URI not found - some features may not work");
  }
}

let cached = global.mongoose;
if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

async function dbConnect() {
  const startTime = Date.now();

  if (cached.conn) {
    // Check if connection is still alive
    if (cached.conn.connection.readyState === 1) {
      console.log("Database connection reused", Date.now() - startTime + "ms");
      return cached.conn;
    } else {
      // Connection is stale, reset cache
      console.log("Stale connection detected, resetting...");
      cached.conn = null;
      cached.promise = null;
    }
  }

  if (!cached.promise) {
    const opts = {
      bufferCommands: false,
      connectTimeoutMS: 20000, // Increased to 20 seconds
      socketTimeoutMS: 20000, // Increased to 20 seconds
      serverSelectionTimeoutMS: 20000, // Increased to 20 seconds
      maxPoolSize: 5, // Reduced pool size for stability
      minPoolSize: 1, // Reduced minimum pool size
      maxIdleTimeMS: 60000, // Increased idle time
      retryWrites: true,
      retryReads: true,
      heartbeatFrequencyMS: 10000, // Check connection every 10s
      compressors: ["zlib"], // Enable compression
    };

    cached.promise = mongoose
      .connect(MONGODB_URI, opts)
      .then((mongoose) => {
        console.log(
          "New database connection established",
          Date.now() - startTime + "ms"
        );
        return mongoose;
      })
      .catch((error) => {
        cached.promise = null; // Reset promise on error
        console.error("Database connection failed:", error);
        throw error;
      });
  }

  try {
    cached.conn = await cached.promise;
    return cached.conn;
  } catch (error) {
    cached.promise = null; // Reset promise on error
    console.error("Database connection error:", error);
    throw error;
  }
}

export { dbConnect };
export default dbConnect;
