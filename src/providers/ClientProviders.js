"use client";

import { HeroUIProvider } from "@heroui/react";
import { SessionProvider } from "next-auth/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { useState } from "react";
import { CompanyProvider } from "./CompanyProvider";

export default function ClientProviders({ children }) {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <SessionProvider
      refetchInterval={300} // Check every 5 minutes (in seconds)
      refetchOnWindowFocus={false} // Don't refetch on window focus
    >
      <QueryClientProvider client={queryClient}>
        <CompanyProvider>
          <HeroUIProvider>
            <Toaster
              theme="light"
              position="top-right"
              richColors
              closeButton
              duration={4000}
            />
            {children}
          </HeroUIProvider>
        </CompanyProvider>
      </QueryClientProvider>
    </SessionProvider>
  );
}
