"use client";
import React from "react";
import SpiderWebAnimation from "./SpiderWebAnimation";

const TechBackground = ({
  variant = "blue", // 'blue', 'purple', 'green', 'orange'
  intensity = "medium", // 'light', 'medium', 'strong'
  className = "",
}) => {
  const variants = {
    blue: {
      lineColor: "rgba(59, 130, 246, 0.6)",
      dotColor: "rgba(59, 130, 246, 0.8)",
      backgroundColor: "rgba(59, 130, 246, 0.05)",
    },
    purple: {
      lineColor: "rgba(147, 51, 234, 0.6)",
      dotColor: "rgba(147, 51, 234, 0.8)",
      backgroundColor: "rgba(147, 51, 234, 0.05)",
    },
    green: {
      lineColor: "rgba(34, 197, 94, 0.6)",
      dotColor: "rgba(34, 197, 94, 0.8)",
      backgroundColor: "rgba(34, 197, 94, 0.05)",
    },
    orange: {
      lineColor: "rgba(249, 115, 22, 0.6)",
      dotColor: "rgba(249, 115, 22, 0.8)",
      backgroundColor: "rgba(249, 115, 22, 0.05)",
    },
  };

  const intensitySettings = {
    light: { dotCount: 40, maxDistance: 80, mouseEffectRadius: 100 },
    medium: { dotCount: 60, maxDistance: 120, mouseEffectRadius: 150 },
    strong: { dotCount: 100, maxDistance: 160, mouseEffectRadius: 200 },
  };

  const selectedVariant = variants[variant] || variants.blue;
  const selectedIntensity =
    intensitySettings[intensity] || intensitySettings.medium;

  return (
    <SpiderWebAnimation
      {...selectedVariant}
      {...selectedIntensity}
      className={className}
    />
  );
};

export default TechBackground;
