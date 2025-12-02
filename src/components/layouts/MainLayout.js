// src/components/layouts/MainLayout.jsx
"use client";

import { motion } from "framer-motion";
import Header from "./Header";
import Sidebar from "./Sidebar";
import { cn } from "@/lib/utils.js";

export default function MainLayout({ children, className, ...props }) {
  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Sidebar */}
      <Sidebar />

      {/* Main content area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <Header />

        {/* Page content */}
        <main className="flex-1 overflow-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className={cn("p-6", className)}
            {...props}
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
