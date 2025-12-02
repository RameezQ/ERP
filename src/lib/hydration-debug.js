"use client";

import { useEffect, useState } from "react";

/**
 * Debug component to help identify hydration issues
 * Only shows in development mode
 */
export function HydrationDebugger({ children, label = "Component" }) {
  const [isClient, setIsClient] = useState(false);
  const [hasHydrationError, setHasHydrationError] = useState(false);

  useEffect(() => {
    setIsClient(true);

    // Listen for hydration errors
    const handleError = (event) => {
      if (event.message && event.message.includes("hydration")) {
        setHasHydrationError(true);
        console.error(`🚨 Hydration error detected in ${label}:`, event);
      }
    };

    window.addEventListener("error", handleError);
    return () => window.removeEventListener("error", handleError);
  }, [label]);

  if (process.env.NODE_ENV === "development" && hasHydrationError) {
    return (
      <div
        style={{
          border: "2px solid red",
          padding: "8px",
          margin: "4px",
          backgroundColor: "#ffe6e6",
        }}
      >
        <strong>⚠️ Hydration Error in {label}</strong>
        <details>
          <summary>Debug Info</summary>
          <p>Client rendered: {isClient ? "✅" : "❌"}</p>
          <p>Check console for details</p>
        </details>
        {children}
      </div>
    );
  }

  return children;
}
