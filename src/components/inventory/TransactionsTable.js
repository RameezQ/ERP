// src/components/inventory/TransactionsTable.js
"use client";

import React from "react";
import { Eye, FileText } from "lucide-react";
import { Skeleton } from "@heroui/react";
import moment from "moment";

const TransactionsTable = ({ data = [], onView, isLoading = false }) => {
  const LoadingSkeleton = () => (
    <>
      {[...Array(7)].map((_, index) => (
        <tr key={index} className="border-b border-gray-100">
          {[...Array(9)].map((_, idx) => (
            <td key={idx} className="px-4 py-3">
              <Skeleton className="h-6 w-full rounded" />
            </td>
          ))}
        </tr>
      ))}
    </>
  );

  const getTypeColor = (type) => {
    switch (type) {
      case "purchase":
        return "bg-green-100 text-green-800";
      case "sale":
        return "bg-blue-100 text-blue-800";
      case "return":
        return "bg-yellow-100 text-yellow-800";
      case "adjustment":
        return "bg-purple-100 text-purple-800";
      case "transfer":
        return "bg-indigo-100 text-indigo-800";
      case "damage":
      case "loss":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "completed":
        return "bg-green-100 text-green-800";
      case "pending":
        return "bg-yellow-100 text-yellow-800";
      case "cancelled":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div className="overflow-x-auto rounded-2xl shadow border border-gray-200 w-full">
      <table className="w-full text-sm text-left table-auto">
        <thead className="bg-gray-50 sticky top-0 z-10 shadow-sm">
          <tr>
            {[
              "Transaction #",
              "Date",
              "Type",
              "Item",
              "Quantity",
              "Previous Stock",
              "New Stock",
              "Amount",
              "Status",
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
                <FileText className="w-12 h-12 mx-auto mb-2 text-gray-300" />
                <p>No transactions found</p>
              </td>
            </tr>
          ) : (
            data.map((transaction, index) => (
              <tr
                key={transaction._id || index}
                className="hover:bg-gray-100 hover:shadow-lg even:bg-gray-50/50 transition-colors"
              >
                {/* Transaction Number */}
                <td className="p-3 border-b border-gray-100 font-medium text-gray-800 whitespace-nowrap">
                  {transaction.transactionNumber}
                </td>

                {/* Date */}
                <td className="p-3 border-b border-gray-100 text-gray-600 whitespace-nowrap">
                  {moment(transaction.transactionDate).format("MMM DD, YYYY")}
                </td>

                {/* Type */}
                <td className="p-3 border-b border-gray-100">
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-medium ${getTypeColor(
                      transaction.type
                    )}`}
                  >
                    {transaction.type}
                  </span>
                </td>

                {/* Item */}
                <td className="p-3 border-b border-gray-100 text-gray-700">
                  {transaction.item?.name || "N/A"}
                </td>

                {/* Quantity */}
                <td className="p-3 border-b border-gray-100 text-center font-semibold">
                  {transaction.quantity}
                </td>

                {/* Previous Stock */}
                <td className="p-3 border-b border-gray-100 text-center text-gray-600">
                  {transaction.previousStock}
                </td>

                {/* New Stock */}
                <td className="p-3 border-b border-gray-100 text-center font-semibold text-gray-800">
                  {transaction.newStock}
                </td>

                {/* Amount */}
                <td className="p-3 border-b border-gray-100 text-gray-700">
                  ${transaction.totalAmount?.toFixed(2) || "0.00"}
                </td>

                {/* Status */}
                <td className="p-3 border-b border-gray-100">
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(
                      transaction.status
                    )}`}
                  >
                    {transaction.status}
                  </span>
                </td>

                {/* Actions */}
                <td className="p-3 border-b border-gray-100">
                  {onView && (
                    <button
                      onClick={() => onView(transaction)}
                      className="p-1.5 hover:bg-blue-50 rounded-lg transition-colors"
                      title="View"
                    >
                      <Eye className="w-4 h-4 text-blue-600" />
                    </button>
                  )}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
};

export default TransactionsTable;
