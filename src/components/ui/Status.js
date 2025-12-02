"use client";

import React from "react";

const StatusBadge = ({ label, bgColor, textColor, Icon, labelclassName }) => {
  return (
    <div
      className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold ${bgColor} ${textColor}`}>
      {Icon && <Icon className="w-4 h-4" />}
      <span className={`${labelclassName}`}> {label}</span>
    </div>
  );
};

export default StatusBadge;
