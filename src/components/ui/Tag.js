"use client";
import React from "react";
import { X } from "lucide-react";

export default function Tag({
  label,
  onRemove,
  className = "",
  color = "default", // default | primary | success | warning | danger
  size = "sm", // sm | md
}) {
  const base = "inline-flex items-center gap-1 rounded-full border px-2 select-none";
  const sizes = {
    sm: "h-7 text-xs",
    md: "h-8 text-sm",
  };
  const colors = {
    default: "bg-gray-100 text-gray-700 border-gray-200",
    primary: "bg-blue-50 text-blue-700 border-blue-200",
    success: "bg-green-50 text-green-700 border-green-200",
    warning: "bg-yellow-50 text-yellow-700 border-yellow-200",
    danger: "bg-red-50 text-red-700 border-red-200",
  };

  return (
    <span className={`${base} ${sizes[size] || sizes.sm} ${colors[color] || colors.default} ${className}`}>
      <span className="truncate max-w-[14rem]">{label}</span>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          className="ml-1 shrink-0 inline-flex items-center justify-center rounded-full hover:bg-black/5"
          aria-label="Remove"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </span>
  );
}

