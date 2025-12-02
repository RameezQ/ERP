// app/lib/theme.js

// Primary color palette for GMS
export const colors = {
  // Primary brand colors
  primary: {
    50: "#eff6ff",
    100: "#dbeafe",
    200: "#bfdbfe",
    300: "#93c5fd",
    400: "#60a5fa",
    500: "#3b82f6", // Main primary color
    600: "#2563eb",
    700: "#1d4ed8",
    800: "#1e40af",
    900: "#1e3a8a",
    950: "#172554",
  },

  // Secondary colors
  secondary: {
    50: "#fafafa",
    100: "#f4f4f5",
    200: "#e4e4e7",
    300: "#d4d4d8",
    400: "#a1a1aa",
    500: "#71717a",
    600: "#52525b",
    700: "#3f3f46",
    800: "#27272a",
    900: "#18181b",
    950: "#09090b",
  },

  // Status colors
  success: {
    50: "#f0fdf4",
    100: "#dcfce7",
    200: "#bbf7d0",
    300: "#86efac",
    400: "#4ade80",
    500: "#22c55e",
    600: "#16a34a",
    700: "#15803d",
    800: "#166534",
    900: "#14532d",
    950: "#052e16",
  },

  warning: {
    50: "#fffbeb",
    100: "#fef3c7",
    200: "#fed7aa",
    300: "#fdba74",
    400: "#fb923c",
    500: "#f59e0b",
    600: "#d97706",
    700: "#b45309",
    800: "#92400e",
    900: "#78350f",
    950: "#451a03",
  },

  error: {
    50: "#fef2f2",
    100: "#fee2e2",
    200: "#fecaca",
    300: "#fca5a5",
    400: "#f87171",
    500: "#ef4444",
    600: "#dc2626",
    700: "#b91c1c",
    800: "#991b1b",
    900: "#7f1d1d",
    950: "#450a0a",
  },

  info: {
    50: "#f0f9ff",
    100: "#e0f2fe",
    200: "#bae6fd",
    300: "#7dd3fc",
    400: "#38bdf8",
    500: "#0ea5e9",
    600: "#0284c7",
    700: "#0369a1",
    800: "#075985",
    900: "#0c4a6e",
    950: "#082f49",
  },

  // GMS brand specific
  brand: {
    blue: "#3b82f6",
    purple: "#8b5cf6",
    gradient: "linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)",
  },
};

// Theme configurations
export const themes = {
  light: {
    name: "light",
    colors: {
      background: "#ffffff",
      foreground: "#1f2937",
      card: "#ffffff",
      "card-foreground": "#1f2937",
      popover: "#ffffff",
      "popover-foreground": "#1f2937",
      primary: colors.primary[500],
      "primary-foreground": "#ffffff",
      secondary: colors.secondary[100],
      "secondary-foreground": colors.secondary[900],
      muted: colors.secondary[100],
      "muted-foreground": colors.secondary[500],
      accent: colors.secondary[100],
      "accent-foreground": colors.secondary[900],
      destructive: colors.error[500],
      "destructive-foreground": "#ffffff",
      border: colors.secondary[200],
      input: colors.secondary[200],
      ring: colors.primary[500],
    },
  },

  dark: {
    name: "dark",
    colors: {
      background: "#0f172a",
      foreground: "#f8fafc",
      card: "#1e293b",
      "card-foreground": "#f8fafc",
      popover: "#1e293b",
      "popover-foreground": "#f8fafc",
      primary: colors.primary[400],
      "primary-foreground": "#1e293b",
      secondary: colors.secondary[800],
      "secondary-foreground": colors.secondary[50],
      muted: colors.secondary[800],
      "muted-foreground": colors.secondary[400],
      accent: colors.secondary[800],
      "accent-foreground": colors.secondary[50],
      destructive: colors.error[400],
      "destructive-foreground": colors.secondary[50],
      border: colors.secondary[800],
      input: colors.secondary[800],
      ring: colors.primary[400],
    },
  },
};

// Utility functions for theme management
export const getThemeColor = (color, shade = 500, theme = "light") => {
  return colors[color]?.[shade] || colors.primary[500];
};

export const getStatusColor = (status) => {
  const statusMap = {
    success: colors.success[500],
    warning: colors.warning[500],
    error: colors.error[500],
    info: colors.info[500],
    primary: colors.primary[500],
  };

  return statusMap[status] || colors.primary[500];
};

// CSS custom properties for dynamic theme switching
export const getCSSVariables = (theme = "light") => {
  const themeColors = themes[theme].colors;
  const cssVars = {};

  Object.entries(themeColors).forEach(([key, value]) => {
    cssVars[`--color-${key}`] = value;
  });

  return cssVars;
};

// Class variants for different color schemes
export const colorVariants = {
  primary: {
    bg: "bg-primary-500",
    hover: "hover:bg-primary-600",
    text: "text-primary-500",
    border: "border-primary-500",
    ring: "ring-primary-500",
  },
  secondary: {
    bg: "bg-secondary-500",
    hover: "hover:bg-secondary-600",
    text: "text-secondary-500",
    border: "border-secondary-500",
    ring: "ring-secondary-500",
  },
  success: {
    bg: "bg-success-500",
    hover: "hover:bg-success-600",
    text: "text-success-500",
    border: "border-success-500",
    ring: "ring-success-500",
  },
  warning: {
    bg: "bg-warning-500",
    hover: "hover:bg-warning-600",
    text: "text-warning-500",
    border: "border-warning-500",
    ring: "ring-warning-500",
  },
  error: {
    bg: "bg-error-500",
    hover: "hover:bg-error-600",
    text: "text-error-500",
    border: "border-error-500",
    ring: "ring-error-500",
  },
  info: {
    bg: "bg-info-500",
    hover: "hover:bg-info-600",
    text: "text-info-500",
    border: "border-info-500",
    ring: "ring-info-500",
  },
};

export default {
  colors,
  themes,
  getThemeColor,
  getStatusColor,
  getCSSVariables,
  colorVariants,
};
