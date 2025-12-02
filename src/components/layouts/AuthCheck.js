"use client";

import { useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

export default function AuthCheck({ children }) {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    // Check if the session is loading
    if (status === "loading") {
      return; // Wait until the session is loaded
    }

    // Check for various session issues
    if (status === "unauthenticated" || !session) {
      toast.error("Session expired. Please log in again.");
      router.replace("/login");
      return;
    }

    // Additional client-side session validations
    if (session?.user) {
      // Check if session is marked as invalid
      if (session.user.sessionValid === false) {
        toast.error("Your session is no longer valid. Please log in again.");
        router.replace("/login");
        return;
      }

      // Check if the session has expired based on creation time
      if (session.user.sessionCreatedAt) {
        const sessionAge = (Date.now() - session.user.sessionCreatedAt) / 1000; // in seconds
        const maxSessionAge = 24 * 60 * 60; // 24 hours in seconds

        if (sessionAge > maxSessionAge) {
          toast.error("Your session has expired. Please log in again.");
          router.replace("/login");
          return;
        }
      }

      // Check if essential user data is missing
      if (!session.user.id || !session.user.email || !session.user.role) {
        toast.error("Session data is invalid. Please log in again.");
        router.replace("/login");
        return;
      }
    }
  }, [session, status, router]);

  // When loading, show nothing (or you could add a loading spinner)
  if (status === "loading") {
    return (
      <div className="flex items-center justify-center w-full h-screen">
        <div className="hourglassBackground">
          <div className="hourglassContainer">
            <div className="hourglassCurves"></div>
            <div className="hourglassCapTop"></div>
            <div className="hourglassGlassTop"></div>
            <div className="hourglassSand"></div>
            <div className="hourglassSandStream"></div>
            <div className="hourglassCapBottom"></div>
            <div className="hourglassGlass"></div>
          </div>
        </div>
      </div>
    );
  }

  // For invalid sessions, we'll redirect in useEffect, but return null here
  if (status === "unauthenticated" || !session) {
    return null;
  }

  // If we get here, the session is valid (or at least basic checks passed)
  return children;
}
