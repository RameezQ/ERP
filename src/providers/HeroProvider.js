"use client";
import * as React from "react";
import { HeroUIProvider } from "@heroui/react";

export default function HeroProvider({ children }) {
  return (
    <HeroUIProvider>
      {children}
    </HeroUIProvider>
  );
}
