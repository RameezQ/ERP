"use client";

import { SessionProvider } from "next-auth/react";

export default function NextAuthProvider({ children, session }) {
  return (
    <SessionProvider
      session={session}
      refetchInterval={300} // Check every 5 minutes (in seconds)
      refetchOnWindowFocus={false} // Don't refetch on window focus
    >
      {children}
    </SessionProvider>
  );
}
