"use client";

import { useEffect, useState } from "react";

/**
 * Hook to detect if component is mounted on client-side
 * Useful for preventing hydration mismatches
 */
export function useIsMounted() {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  return isMounted;
}

/**
 * Component that only renders children on client-side
 * Prevents hydration mismatches for client-only content
 */
export function ClientOnly({ children, fallback = null }) {
  const isMounted = useIsMounted();

  if (!isMounted) {
    return fallback;
  }

  return children;
}
