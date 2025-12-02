"use client";
import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Pencil,
  Trash2,
  ImageOff,
  Building2,
  Phone,
  Mail,
  Globe,
  MapPin,
  MessageCircle,
  FileText,
  Hash,
  CreditCard,
  Clipboard,
  ExternalLink,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { Spinner } from "@heroui/react";
import StatusBadge from "../../ui/Status";
import { companyStatus } from "@/utils/Enums";
import Image from "next/image";
import { useAuth } from "@/lib/useAuth";

// Helper function to adjust color opacity
const getColorWithOpacity = (color, opacity) => {
  if (!color) return null;

  // Handle hex colors
  if (color.startsWith("#")) {
    const hex = color.replace("#", "");
    const r = parseInt(hex.substr(0, 2), 16);
    const g = parseInt(hex.substr(2, 2), 16);
    const b = parseInt(hex.substr(4, 2), 16);
    return `rgba(${r}, ${g}, ${b}, ${opacity})`;
  }

  // Handle rgb/rgba colors
  if (color.startsWith("rgb")) {
    const match = color.match(/\d+/g);
    if (match && match.length >= 3) {
      return `rgba(${match[0]}, ${match[1]}, ${match[2]}, ${opacity})`;
    }
  }

  return color;
};

// Helper to determine if color is light or dark
const isLightColor = (color) => {
  if (!color) return true;

  let r, g, b;

  if (color.startsWith("#")) {
    const hex = color.replace("#", "");
    r = parseInt(hex.substr(0, 2), 16);
    g = parseInt(hex.substr(2, 2), 16);
    b = parseInt(hex.substr(4, 2), 16);
  } else if (color.startsWith("rgb")) {
    const match = color.match(/\d+/g);
    if (match && match.length >= 3) {
      [r, g, b] = match.map(Number);
    }
  }

  // Calculate perceived brightness
  const brightness = (r * 299 + g * 587 + b * 114) / 1000;
  return brightness > 128;
};

const Cells = ({ data = [], onEdit, onDelete, isLoading }) => {
  const { permissions } = useAuth();
  const canEditCompanies = permissions?.hasPermission?.("Companies.edit");
  const canDeleteCompanies = permissions?.hasPermission?.("Companies.delete");
  const [deletingId, setDeletingId] = useState(null);

  const handleDelete = async (item) => {
    setDeletingId(item._id);
    try {
      await onDelete(item);
    } finally {
      setDeletingId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-12">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!data.length) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center py-16"
      >
        <div className="p-4 bg-gray-100 rounded-full w-20 h-20 mx-auto mb-6 flex items-center justify-center">
          <AlertCircle className="h-10 w-10 text-gray-400" />
        </div>
        <h3 className="text-xl font-semibold text-gray-700 mb-2">
          No Companies Found
        </h3>
        <p className="text-gray-500 max-w-md mx-auto">
          You haven&apos;t added any companies yet. Create your first company to
          get started with your organization management.
        </p>
      </motion.div>
    );
  }

  return (
    <div className="space-y-6">
      <AnimatePresence>
        {data.map((item, index) => {
          // Get brand color and create variations
          const brandColor = item.brandColor || "#3b82f6"; // Default to blue-600
          const isLight = isLightColor(brandColor);
          const bgColor = getColorWithOpacity(brandColor, 0.05);
          const borderColor = getColorWithOpacity(brandColor, 0.2);
          const hoverBorderColor = getColorWithOpacity(brandColor, 0.4);

          // Determine text colors based on background brightness
          const textColor = isLight ? "text-gray-900" : "text-gray-900";
          const subtextColor = isLight ? "text-gray-600" : "text-gray-700";

          const currentStatus = item.status || "active";
          const statusInfo = companyStatus.find(
            (s) => s.value === currentStatus
          );

          return (
            <motion.div
              key={item._id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ delay: index * 0.1, duration: 0.3 }}
              className="group border p-6 rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300"
              style={{
                background: `linear-gradient(to bottom right, ${getColorWithOpacity(
                  brandColor,
                  0.1
                )}, ${getColorWithOpacity(brandColor, 0.2)})`,
                borderColor: getColorWithOpacity(brandColor, 0.3),
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor =
                  hoverBorderColor || "#93c5fd";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = borderColor || "#e5e7eb";
              }}
            >
              <div className="flex flex-col lg:flex-row items-start gap-6">
                {/* Company Logo */}
                <div className="relative">
                  <div
                    className="w-24 h-16  rounded-2xl border-2 overflow-hidden flex items-center justify-center shrink-0 transition-colors duration-300"
                    style={{
                      background: `linear-gradient(to bottom right, ${getColorWithOpacity(
                        brandColor,
                        0.1
                      )}, ${getColorWithOpacity(brandColor, 0.2)})`,
                      borderColor: getColorWithOpacity(brandColor, 0.3),
                    }}
                  >
                    {item.logo?.length > 0 ? (
                      <img
                        width={96}
                        height={64}
                        src={item.logo[0]?.url}
                        alt={`${item.companyName} logo`}
                        className="w-full h-full object-contain p-2"
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center">
                        <Building2
                          className="w-8 h-8 mb-1"
                          style={{ color: brandColor }}
                        />
                        <span
                          className="text-xs font-medium"
                          style={{
                            color: getColorWithOpacity(brandColor, 0.7),
                          }}
                        >
                          LOGO
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Company Information */}
                <div className="flex-1 space-y-6 w-full">
                  {/* Header Section */}
                  <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-3">
                        <h3
                          className={`text-2xl font-bold ${textColor} transition-colors duration-200`}
                        >
                          {item.companyName}
                        </h3>
                        {statusInfo && (
                          <StatusBadge
                            label={statusInfo.name}
                            Icon={statusInfo.icon}
                            bgColor={statusInfo.bgColor}
                            textColor={statusInfo.textColor}
                          />
                        )}
                      </div>

                      {item.email && (
                        <div
                          className={`flex items-center gap-2 ${subtextColor}`}
                        >
                          <Mail className="w-4 h-4" />
                          <a
                            href={`mailto:${item.email}`}
                            className="hover:underline transition-colors duration-200"
                            style={{ color: brandColor }}
                          >
                            {item.email}
                          </a>
                        </div>
                      )}
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-2">
                      {canEditCompanies && (
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => onEdit(item)}
                          className="p-3 rounded-xl transition-all duration-200 border-2 cursor-pointer"
                          style={{
                            color: brandColor,
                            backgroundColor: getColorWithOpacity(
                              brandColor,
                              0.1
                            ),
                            borderColor: getColorWithOpacity(brandColor, 0.3),
                          }}
                          title="Edit Company"
                        >
                          <Pencil size={18} />
                        </motion.button>
                      )}
                      {canDeleteCompanies && (
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => handleDelete(item)}
                          disabled={deletingId === item._id}
                          className="p-3 text-red-600 hover:text-red-800 cursor-pointer hover:bg-red-50 rounded-xl transition-all duration-200 border-2 border-red-200 hover:border-red-300 disabled:opacity-50"
                          title="Delete Company"
                        >
                          {deletingId === item._id ? (
                            <Loader2 size={18} className="animate-spin" />
                          ) : (
                            <Trash2 size={18} />
                          )}
                        </motion.button>
                      )}
                    </div>
                  </div>

                  {/* Information Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {/* Contact Information */}
                    {item.mobileNo && (
                      <div
                        className="flex items-center gap-3 p-3 rounded-xl transition-colors duration-200"
                        style={{
                          backgroundColor: getColorWithOpacity(
                            brandColor,
                            0.08
                          ),
                        }}
                      >
                        <div
                          className="p-2 rounded-lg"
                          style={{
                            backgroundColor: getColorWithOpacity(
                              brandColor,
                              0.15
                            ),
                          }}
                        >
                          <Phone
                            className="w-4 h-4"
                            style={{ color: brandColor }}
                          />
                        </div>
                        <div>
                          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                            Mobile
                          </span>
                          <p className={`text-sm font-medium ${textColor}`}>
                            {item.mobileNo}
                          </p>
                        </div>
                      </div>
                    )}

                    {item.whatsapp && (
                      <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors duration-200">
                        <div className="p-2 bg-green-100 rounded-lg">
                          <MessageCircle className="w-4 h-4 text-green-600" />
                        </div>
                        <div>
                          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                            WhatsApp
                          </span>
                          <p className={`text-sm font-medium ${textColor}`}>
                            {item.whatsapp}
                          </p>
                        </div>
                      </div>
                    )}

                    {item.website && (
                      <div
                        className="flex items-center gap-3 p-3 rounded-xl transition-colors duration-200"
                        style={{
                          backgroundColor: getColorWithOpacity(
                            brandColor,
                            0.08
                          ),
                        }}
                      >
                        <div
                          className="p-2 rounded-lg"
                          style={{
                            backgroundColor: getColorWithOpacity(
                              brandColor,
                              0.15
                            ),
                          }}
                        >
                          <Globe
                            className="w-4 h-4"
                            style={{ color: brandColor }}
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                            Website
                          </span>
                          <div className="flex items-center gap-1">
                            <a
                              href={
                                item.website.startsWith("http")
                                  ? item.website
                                  : `https://${item.website}`
                              }
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sm font-medium hover:underline truncate"
                              style={{ color: brandColor }}
                            >
                              {item.website}
                            </a>
                            <ExternalLink className="w-3 h-3 text-gray-400" />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Registration Information */}
                    {item.regNo && (
                      <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors duration-200">
                        <div className="p-2 bg-orange-100 rounded-lg">
                          <Clipboard className="w-4 h-4 text-orange-600" />
                        </div>
                        <div>
                          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                            Reg No
                          </span>
                          <p className={`text-sm font-medium ${textColor}`}>
                            {item.regNo}
                          </p>
                        </div>
                      </div>
                    )}

                    {item.ntn && (
                      <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors duration-200">
                        <div className="p-2 bg-indigo-100 rounded-lg">
                          <Hash className="w-4 h-4 text-indigo-600" />
                        </div>
                        <div>
                          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                            NTN
                          </span>
                          <p className={`text-sm font-medium ${textColor}`}>
                            {item.ntn}
                          </p>
                        </div>
                      </div>
                    )}

                    {item.taxId && (
                      <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors duration-200">
                        <div className="p-2 bg-yellow-100 rounded-lg">
                          <CreditCard className="w-4 h-4 text-yellow-600" />
                        </div>
                        <div>
                          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                            Tax ID
                          </span>
                          <p className={`text-sm font-medium ${textColor}`}>
                            {item.taxId}
                          </p>
                        </div>
                      </div>
                    )}

                    {item.uan && (
                      <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors duration-200">
                        <div className="p-2 bg-teal-100 rounded-lg">
                          <FileText className="w-4 h-4 text-teal-600" />
                        </div>
                        <div>
                          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                            UAN
                          </span>
                          <p className={`text-sm font-medium ${textColor}`}>
                            {item.uan}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Address Section */}
                  {item.address && (
                    <div className="border-t border-gray-100 pt-4">
                      <div className="flex items-start gap-3">
                        <div className="p-2 bg-red-100 rounded-lg mt-1">
                          <MapPin className="w-4 h-4 text-red-600" />
                        </div>
                        <div>
                          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                            Address
                          </span>
                          <p
                            className={`text-sm leading-relaxed mt-1 ${subtextColor}`}
                          >
                            {item.address}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Created By Footer */}
                  {item.createdBy && (
                    <div className="border-t border-gray-100 pt-3">
                      <div className="flex items-center justify-between text-xs text-gray-500">
                        <span>
                          Created by:{" "}
                          <span className="font-medium">
                            {item.createdBy.name || "Unknown"}
                          </span>
                        </span>
                        {item.createdAt && (
                          <span>
                            {new Date(item.createdAt).toLocaleDateString(
                              "en-US",
                              {
                                year: "numeric",
                                month: "short",
                                day: "numeric",
                              }
                            )}
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};

export default Cells;
