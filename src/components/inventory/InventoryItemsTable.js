// src/components/inventory/InventoryItemsTable.js
"use client";

import React from "react";
import { Pencil, Trash2, Eye, Package } from "lucide-react";
import { Skeleton } from "@heroui/react";
import StatusBadge from "../ui/Status";
import Image from "next/image";

const InventoryItemsTable = ({
  data = [],
  onView,
  onEdit,
  onDelete,
  isLoading = false,
}) => {
  const LoadingSkeleton = () => (
    <>
      {[...Array(7)].map((_, index) => (
        <tr key={index} className="border-b border-gray-100">
          {[...Array(10)].map((_, idx) => (
            <td key={idx} className="px-4 py-3">
              <Skeleton className="h-6 w-full rounded" />
            </td>
          ))}
        </tr>
      ))}
    </>
  );

  const getStockStatusColor = (item) => {
    if (item.currentStock === 0) return "bg-red-100 text-red-800";
    if (item.currentStock <= item.reorderLevel)
      return "bg-orange-100 text-orange-800";
    if (item.currentStock <= item.minStockLevel)
      return "bg-yellow-100 text-yellow-800";
    if (item.currentStock >= item.maxStockLevel)
      return "bg-purple-100 text-purple-800";
    return "bg-green-100 text-green-800";
  };

  const getStockStatusText = (item) => {
    if (item.currentStock === 0) return "Out of Stock";
    if (item.currentStock <= item.reorderLevel) return "Critical";
    if (item.currentStock <= item.minStockLevel) return "Low";
    if (item.currentStock >= item.maxStockLevel) return "Overstocked";
    return "Normal";
  };

  return (
    <div className="overflow-x-auto rounded-2xl shadow border border-gray-200 w-full">
      <table className="w-full text-sm text-left table-auto">
        <thead className="bg-gray-50 sticky top-0 z-10 shadow-sm">
          <tr>
            {[
              "Item Code",
              "Name",
              "Category",
              "Current Stock",
              "Unit",
              "Status",
              "Cost Price",
              "Selling Price",
              "Supplier",
              "Actions",
            ].map((head, idx) => (
              <th
                key={idx}
                className="p-3 border-b border-gray-200 font-semibold text-gray-700 text-sm whitespace-nowrap"
              >
                {head}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {isLoading ? (
            <LoadingSkeleton />
          ) : data.length === 0 ? (
            <tr>
              <td colSpan="10" className="text-center py-8 text-gray-500">
                <Package className="w-12 h-12 mx-auto mb-2 text-gray-300" />
                <p>No inventory items found</p>
              </td>
            </tr>
          ) : (
            data.map((item, index) => (
              <tr
                key={item._id || index}
                className="hover:bg-gray-100 hover:shadow-lg even:bg-gray-50/50 transition-colors"
              >
                {/* Item Code */}
                <td className="p-3 border-b border-gray-100 font-medium text-gray-800 whitespace-nowrap">
                  {item.itemCode}
                </td>

                {/* Name */}
                <td className="p-3 border-b border-gray-100">
                  <div className="flex items-center gap-2">
                    {item.images?.[0]?.url ? (
                      <Image
                        width={32}
                        height={32}
                        src={item.images[0].url}
                        alt={item.name}
                        className="w-8 h-8 rounded object-cover"
                      />
                    ) : (
                      <div className="w-8 h-8 bg-gray-200 rounded flex items-center justify-center">
                        <Package className="w-4 h-4 text-gray-400" />
                      </div>
                    )}
                    <span className="font-medium text-gray-800">
                      {item.name}
                    </span>
                  </div>
                </td>

                {/* Category */}
                <td className="p-3 border-b border-gray-100 text-gray-600">
                  {item.category?.name || "N/A"}
                </td>

                {/* Current Stock */}
                <td className="p-3 border-b border-gray-100 text-center font-semibold">
                  {item.currentStock}
                </td>

                {/* Unit */}
                <td className="p-3 border-b border-gray-100 text-gray-600 uppercase">
                  {item.unit}
                </td>

                {/* Status */}
                <td className="p-3 border-b border-gray-100">
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-medium ${getStockStatusColor(
                      item
                    )}`}
                  >
                    {getStockStatusText(item)}
                  </span>
                </td>

                {/* Cost Price */}
                <td className="p-3 border-b border-gray-100 text-gray-700">
                  ${item.costPrice?.toFixed(2) || "0.00"}
                </td>

                {/* Selling Price */}
                <td className="p-3 border-b border-gray-100 text-gray-700">
                  ${item.sellingPrice?.toFixed(2) || "0.00"}
                </td>

                {/* Supplier */}
                <td className="p-3 border-b border-gray-100 text-gray-600">
                  {item.supplier?.name || "N/A"}
                </td>

                {/* Actions */}
                <td className="p-3 border-b border-gray-100">
                  <div className="flex gap-2">
                    {onView && (
                      <button
                        onClick={() => onView(item)}
                        className="p-1.5 hover:bg-blue-50 rounded-lg transition-colors"
                        title="View"
                      >
                        <Eye className="w-4 h-4 text-blue-600" />
                      </button>
                    )}
                    {onEdit && (
                      <button
                        onClick={() => onEdit(item)}
                        className="p-1.5 hover:bg-green-50 rounded-lg transition-colors"
                        title="Edit"
                      >
                        <Pencil className="w-4 h-4 text-green-600" />
                      </button>
                    )}
                    {onDelete && (
                      <button
                        onClick={() => onDelete(item)}
                        className="p-1.5 hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4 text-red-600" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
};

export default InventoryItemsTable;
