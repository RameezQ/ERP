// app/providers/ToastProvider.js
"use client";

import { Toaster } from "sonner";

export default function ToastProvider() {
  return (
    <Toaster
      theme="light"
      position="top-right"
      richColors
      closeButton
      duration={4000}
      visibleToasts={5}
      toastOptions={{
        style: {
          fontFamily: "inherit",
        },
        classNames: {
          error: "border-red-500",
          success: "border-green-500",
          warning: "border-yellow-500",
          info: "border-blue-500",
        },
      }}
    />
  );
}
