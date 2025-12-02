// src/components/inventory/StockAnalytics.js
"use client";

import React from "react";
import {
  Package,
  TrendingDown,
  AlertTriangle,
  TrendingUp,
  DollarSign,
} from "lucide-react";
import { Skeleton } from "@heroui/react";

const StockAnalytics = ({ data, isLoading }) => {
  const analytics = [
    {
      title: "Total Items",
      value: data?.totalItems || 0,
      icon: Package,
      color: "bg-blue-500",
      bgColor: "bg-blue-50",
    },
    {
      title: "Total Value",
      value: `$${(data?.totalValue || 0).toLocaleString()}`,
      icon: DollarSign,
      color: "bg-green-500",
      bgColor: "bg-green-50",
    },
    {
      title: "Critical Stock",
      value: data?.criticalStockItems || 0,
      icon: AlertTriangle,
      color: "bg-red-500",
      bgColor: "bg-red-50",
    },
    {
      title: "Low Stock",
      value: data?.lowStockItems || 0,
      icon: TrendingDown,
      color: "bg-orange-500",
      bgColor: "bg-orange-50",
    },
    {
      title: "Overstocked",
      value: data?.overstockedItems || 0,
      icon: TrendingUp,
      color: "bg-purple-500",
      bgColor: "bg-purple-50",
    },
    {
      title: "Out of Stock",
      value: data?.outOfStockItems || 0,
      icon: Package,
      color: "bg-gray-500",
      bgColor: "bg-gray-50",
    },
  ];

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-6">
        {[...Array(6)].map((_, index) => (
          <div
            key={index}
            className="bg-white rounded-xl shadow-sm border border-gray-200 p-4"
          >
            <Skeleton className="h-4 w-20 mb-2 rounded" />
            <Skeleton className="h-8 w-16 mb-2 rounded" />
            <Skeleton className="h-10 w-10 rounded-lg" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-6">
      {analytics.map((item, index) => {
        const Icon = item.icon;
        return (
          <div
            key={index}
            className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 hover:shadow-md transition-shadow"
          >
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-gray-600">{item.title}</p>
              <div className={`p-2 rounded-lg ${item.bgColor}`}>
                <Icon
                  className={`w-5 h-5 text-white ${item.color.replace(
                    "bg-",
                    "text-"
                  )}`}
                />
              </div>
            </div>
            <p className="text-2xl font-bold text-gray-900">{item.value}</p>
          </div>
        );
      })}
    </div>
  );
};

export default StockAnalytics;
