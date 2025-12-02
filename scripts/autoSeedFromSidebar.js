#!/usr/bin/env node
// 🚀 SIMPLE AUTO-SEED - Just run this when you add modules

import dotenv from 'dotenv';
import dbConnect from "../src/lib/dbConnect.js";
import Permission from "../src/models/Permission.js";

// Load environment variables from .env.local
dotenv.config({ path: '.env.local' });

async function seedFromSidebar() {
  try {
    console.log("🌱 Seeding permissions from sidebar...");
    console.log("🔗 MongoDB URI:", process.env.MONGODB_URI ? "✅ Found" : "❌ Missing");
    
    await dbConnect();
    console.log("🔗 Database connected");

    const result = await Permission.seedDefaults();

    console.log("✅ Done! All modules from sidebar are now permissions");
    process.exit(0);
  } catch (error) {
    console.error("❌ Error:", error.message);
    process.exit(1);
  }
}

seedFromSidebar();
