// app/providers/ThemeProvider.js
"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { getCSSVariables, themes } from "../lib/theme.js";

const ThemeContext = createContext({
  theme: "light",
  setTheme: () => {},
  primaryColor: "#3b82f6",
  setPrimaryColor: () => {},
});

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
};

export default function ThemeProvider({ children }) {
  const [theme, setTheme] = useState("light");
  const [primaryColor, setPrimaryColor] = useState("#3b82f6");
  const [mounted, setMounted] = useState(false);

  // Load theme from localStorage on mount
  useEffect(() => {
    setMounted(true);

    const savedTheme = localStorage.getItem("gms-theme");
    const savedPrimaryColor = localStorage.getItem("gms-primary-color");

    if (savedTheme && themes[savedTheme]) {
      setTheme(savedTheme);
    } else {
      // Auto-detect system preference
      const systemTheme = window.matchMedia("(prefers-color-scheme: dark)")
        .matches
        ? "dark"
        : "light";
      setTheme(systemTheme);
    }

    if (savedPrimaryColor) {
      setPrimaryColor(savedPrimaryColor);
    }
  }, []);

  // Apply CSS variables when theme changes
  useEffect(() => {
    const root = document.documentElement;
    const cssVars = getCSSVariables(theme);

    Object.entries(cssVars).forEach(([property, value]) => {
      root.style.setProperty(property, value);
    });

    // Add theme class to body
    document.body.className = document.body.className.replace(/theme-\w+/g, "");
    document.body.classList.add(`theme-${theme}`);

    // Save to localStorage
    localStorage.setItem("gms-theme", theme);
  }, [theme]);

  // Apply primary color
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--color-primary", primaryColor);
    localStorage.setItem("gms-primary-color", primaryColor);
  }, [primaryColor]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === "light" ? "dark" : "light"));
  };

  const value = {
    theme,
    setTheme,
    toggleTheme,
    primaryColor,
    setPrimaryColor,
    isDark: theme === "dark",
    isLight: theme === "light",
  };

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}
