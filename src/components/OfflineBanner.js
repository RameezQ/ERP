// components/OfflineBanner.jsx
"use client";

import React, { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";

export default function OfflineBanner() {
  const [isOffline, setIsOffline] = useState(false);
  const [isDbOffline, setIsDbOffline] = useState(false);
  const [isRetrying, setIsRetrying] = useState(false);
  const [isAppReady, setIsAppReady] = useState(false);
  const [consecutiveFailures, setConsecutiveFailures] = useState(0);

  // Track when we last successfully checked connectivity
  const lastSuccessfulCheckRef = React.useRef(0);

  const checkConnectivity = async () => {
    // Check basic internet connectivity
    if (typeof navigator !== "undefined") {
      setIsOffline(!navigator.onLine);

      // If no internet, don't check database
      if (!navigator.onLine) {
        setIsDbOffline(true);
        return;
      }
    }

    // Skip unnecessary checks if we've checked recently and everything was fine
    const now = Date.now();
    const timeSinceLastCheck = now - lastSuccessfulCheckRef.current;
    if (
      isAppReady &&
      !isDbOffline &&
      timeSinceLastCheck < 180000 &&
      consecutiveFailures === 0
    ) {
      // Skip database check if we've had a successful check in the last 3 minutes
      // and there are no reported issues
      return;
    }

    // Check database connectivity only if we have internet
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // Increased timeout slightly for reliability

      const response = await fetch("/api/health-check", {
        method: "GET",
        signal: controller.signal,
        cache: "no-store", // Use no-store to prevent caching the response
      });

      clearTimeout(timeoutId);

      if (response.ok) {
        setIsDbOffline(false);
        setIsRetrying(false);
        setIsAppReady(true);
        setConsecutiveFailures(0);
        lastSuccessfulCheckRef.current = Date.now(); // Track successful check time
      } else {
        setIsDbOffline(true);
        setConsecutiveFailures((prev) => prev + 1);
      }
    } catch (error) {
      // Only show error if app was previously ready (prevents showing errors during startup)
      if (isAppReady || consecutiveFailures > 2) {
        console.log("Database connectivity check failed:", error.message);
        setIsDbOffline(true);
        setConsecutiveFailures((prev) => prev + 1);
      }
    }
  };

  const retryConnection = async () => {
    setIsRetrying(true);
    await checkConnectivity();
    setTimeout(() => setIsRetrying(false), 2000);
  };

  useEffect(() => {
    // Initial check with a longer delay to allow app to start completely
    const initialCheck = setTimeout(() => {
      checkConnectivity();
    }, 5000);

    const handleOffline = () => {
      setIsOffline(true);
      setIsDbOffline(true);
    };

    const handleOnline = () => {
      setIsOffline(false);
      // Recheck database connectivity when coming back online
      setTimeout(checkConnectivity, 3000);
    };

    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);

    // Handle visibility change - only check if coming back from hidden state
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible" && isAppReady) {
        // Only check when becoming visible again after being hidden
        if (window._lastVisState === "hidden") {
          setTimeout(checkConnectivity, 2000);
        }
        window._lastVisState = "visible";
      } else {
        window._lastVisState = "hidden";
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    // Initialize last visibility state
    window._lastVisState = document.visibilityState;

    // Periodic connectivity check - only after app is ready
    // Using a more conservative approach to health checks
    const interval = setInterval(() => {
      // Only check if the app is fully ready or we've had failures
      if (
        (isAppReady && document.visibilityState === "visible") ||
        consecutiveFailures > 0
      ) {
        checkConnectivity();
      }
    }, 300000); // Check every 5 minutes

    return () => {
      clearTimeout(initialCheck);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      clearInterval(interval);
    };
  }, [isAppReady, consecutiveFailures]);

  // Don't show banner during initial app startup or if we haven't confirmed connectivity issues
  if ((!isOffline && !isDbOffline) || (!isAppReady && consecutiveFailures <= 2))
    return null;

  const handleRetry = () => {
    if (!isRetrying) {
      retryConnection();
    }
  };

  const getBannerMessage = () => {
    if (isOffline) {
      return "No Internet Connection - Please check your network";
    }
    if (isRetrying) {
      return "Reconnecting to server...";
    }
    if (isDbOffline) {
      return "Server Connection Issue - Some features may be unavailable";
    }
    return "Connection Issue";
  };

  const getBannerColor = () => {
    if (isOffline) return "bg-red-500";
    if (isRetrying) return "bg-yellow-500";
    return "bg-orange-500";
  };

  return (
    <div
      className={`fixed top-0 w-full ${getBannerColor()} text-white text-center p-3 flex items-center justify-center gap-3 shadow-lg z-50 animate-slide-down`}
    >
      <WifiOff className="w-5 h-5 flex-shrink-0" />
      <span className="text-sm font-medium">{getBannerMessage()}</span>
      {(isDbOffline || isOffline) && !isRetrying && (
        <button
          onClick={handleRetry}
          disabled={isRetrying}
          className="ml-2 px-3 py-1 bg-white/20 hover:bg-white/30 text-white text-sm rounded-md transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
        >
          Retry
        </button>
      )}
      {isRetrying && (
        <div className="ml-2 flex items-center gap-1">
          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
        </div>
      )}
    </div>
  );
}
