"use client";

import { useEffect, useState } from "react";

/**
 * NoSSR Component - Prevents server-side rendering completely
 * This is the most robust solution for hydration mismatches
 */
export default function NoSSR({ children, fallback = null }) {
  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  if (!hasMounted) {
    return fallback;
  }

  return children;
}

/**
 * Hook version of NoSSR for conditional rendering
 */
export function useNoSSR() {
  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  return hasMounted;
}
