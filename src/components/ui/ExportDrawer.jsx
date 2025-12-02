"use client";
import React, { useState } from "react";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerBody,
  DrawerFooter,
  Button,
  useDisclosure,
  DateRangePicker,
  Select,
  SelectItem,
  Spinner,
  Tooltip,
} from "@heroui/react";
import moment from "moment";
import * as XLSX from "xlsx";
import { toast } from "sonner";
import { Download } from "lucide-react";
import IconButton from "./IconButton";

const ExportDrawer = ({
  route,
  title = "Export Data",
  fileName = "Exported_Records",
  additionalParams = {},
  ButtonName = "Export",
  showStatusFilter = true,
  showDateRange = true,
  description = "Select filters to export data",
  status = [],
}) => {
  const { isOpen, onOpen, onOpenChange } = useDisclosure();
  const [dateRange, setDateRange] = useState({
    start: moment().startOf("month"),
    end: moment().endOf("month"),
  });
  const [selectedStatus, setSelectedStatus] = useState("");
  const [loading, setLoading] = useState(false);
  const [previewData, setPreviewData] = useState({
    total: 0,
    stats: {},
    availableStatuses: [],
  });

  // Handle date range change from DateRangePicker
  const handleDateRangeChange = (range) => {
    if (range && range.start && range.end) {
      setDateRange({
        start: moment(range.start.toString()),
        end: moment(range.end.toString()),
      });
    }
  };

  // Fetch preview data when filters change
  const fetchPreviewData = async () => {
    if (!route) return;

    try {
      const params = new URLSearchParams({
        preview: "true", // Tell the route to return preview data only
        ...additionalParams,
      });

      // Add date range if showDateRange is true
      if (showDateRange) {
        params.append("from", dateRange.start.format("YYYY-MM-DD"));
        params.append("to", dateRange.end.format("YYYY-MM-DD"));
      }

      if (selectedStatus && showStatusFilter) {
        params.append("status", selectedStatus);
      }

      const response = await fetch(`${route}?${params}`);
      const data = await response.json();

      if (data.success) {
        setPreviewData({
          total: data.total || 0,
          stats: data.stats || {},
          availableStatuses: data.availableStatuses || status,
        });
      }
    } catch (error) {
      console.error("Preview fetch error:", error);
    }
  };

  // Fetch preview data when drawer opens or filters change
  React.useEffect(() => {
    if (isOpen) {
      fetchPreviewData();
    }
  }, [isOpen, dateRange, selectedStatus]);

  const handleExport = async () => {
    if (!route) {
      toast.error("Export route not configured");
      return;
    }

    setLoading(true);
    try {
      // Build query parameters
      const params = new URLSearchParams({
        export: "true", // Tell the route this is an export request
        ...additionalParams,
      });

      // Add date range if showDateRange is true
      if (showDateRange) {
        params.append("from", dateRange.start.format("YYYY-MM-DD"));
        params.append("to", dateRange.end.format("YYYY-MM-DD"));
      }

      if (selectedStatus && showStatusFilter) {
        params.append("status", selectedStatus);
      }

      // Fetch data from API
      const response = await fetch(`${route}?${params}`);
      const data = await response.json();

      if (!data.success) {
        toast.error(data.error || "Failed to fetch data");
        return;
      }

      // The route should return ready-to-export data
      const exportData = data.exportData || [];

      if (!exportData || exportData.length === 0) {
        toast.warning("No records available for selected filters");
        return;
      }

      // Create workbook and worksheet
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(exportData);

      // Use column configuration from API if provided
      if (data.columnConfig) {
        ws["!cols"] = data.columnConfig;
      } else {
        // Auto-size columns based on content
        const columnWidths = [];
        if (exportData.length > 0) {
          Object.keys(exportData[0]).forEach((key, index) => {
            const maxLength = Math.max(
              key.length,
              ...exportData.map((row) => String(row[key] || "").length)
            );
            columnWidths[index] = {
              wch: Math.min(Math.max(maxLength + 2, 10), 50),
            };
          });
        }
        ws["!cols"] = columnWidths;
      }

      // Add worksheet to workbook
      const sheetName = (data.sheetName || title)
        .replace(/[^a-zA-Z0-9]/g, "_")
        .substring(0, 31);
      XLSX.utils.book_append_sheet(wb, ws, sheetName);

      // Generate filename - use filename from API if provided
      let filename = data.filename || fileName;
      if (showDateRange && !data.filename) {
        const startDate = dateRange.start.format("YYYY-MM-DD");
        const endDate = dateRange.end.format("YYYY-MM-DD");
        filename = `${fileName}_${startDate}_to_${endDate}`;
      } else if (!data.filename) {
        filename = `${fileName}_${moment().format("YYYY-MM-DD")}`;
      }

      if (!filename.endsWith(".xlsx")) {
        filename += ".xlsx";
      }

      XLSX.writeFile(wb, filename);

      toast.success(`Export successful! (${exportData.length} records)`);
      onOpenChange(false); // Close drawer after successful export
    } catch (error) {
      console.error("Export error:", error);
      toast.error("Failed to export records. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Use statuses from preview data if available, otherwise use prop
  const availableStatuses =
    previewData.availableStatuses.length > 0
      ? previewData.availableStatuses
      : status;

  return (
    <>
      <Tooltip content="Export to Excel">
        <IconButton size="sm" className="!w-[22px]" color="success" variant="solid" onPress={onOpen}>
          <Download className="w-4 h-4 text-white" />
        </IconButton>
      </Tooltip>
      <Drawer
        isDismissable={false}
        isKeyboardDismissDisabled={true}
        isOpen={isOpen}
        onOpenChange={onOpenChange}
        size="5xl"
      >
        <DrawerContent>
          {(onClose) => (
            <>
              <DrawerHeader className="flex flex-col gap-1 text-gray-600">
                <h3 className="text-lg font-semibold">{title}</h3>
                <p className="text-sm text-gray-500">{description}</p>
              </DrawerHeader>

              <DrawerBody className="gap-6">
                {showDateRange && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Select Date Range
                    </label>
                    <DateRangePicker
                      className="max-w-full"
                      label="Date Range"
                      variant="bordered"
                      onChange={handleDateRangeChange}
                    />
                  </div>
                )}

                {/* Status Filter */}
                {showStatusFilter && availableStatuses.length > 0 && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Filter by Status
                    </label>
                    <Select
                      size="md"
                      label="Select Status"
                      placeholder="All Statuses"
                      variant="bordered"
                      selectedKeys={selectedStatus ? [selectedStatus] : []}
                      onSelectionChange={(keys) => {
                        const selected = Array.from(keys)[0];
                        setSelectedStatus(selected || "");
                      }}
                    >
                      {availableStatuses.map((s) => (
                        <SelectItem
                          key={s}
                          value={s}
                          className="text-gray-600 capitalize"
                        >
                          {s
                            .replace(/([A-Z])/g, " $1")
                            .replace(/^./, (str) => str.toUpperCase())}
                        </SelectItem>
                      ))}
                    </Select>
                  </div>
                )}

                {/* Preview Info */}
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="text-sm font-medium text-gray-700 mb-2">
                    Export Preview
                  </h4>
                  <div className="text-sm text-gray-600 space-y-1">
                    {showDateRange && (
                      <p>
                        • Date Range: {dateRange.start.format("MMM DD, YYYY")} -{" "}
                        {dateRange.end.format("MMM DD, YYYY")}
                      </p>
                    )}
                    {showStatusFilter && (
                      <p>• Status Filter: {selectedStatus || "All Statuses"}</p>
                    )}
                    <p>• Total Records: {previewData.total}</p>

                    {/* Status breakdown */}
                    {Object.keys(previewData.stats).length > 0 && (
                      <div className="mt-2 pt-2 border-t border-gray-200">
                        <p className="font-medium text-gray-700 mb-1">
                          Status Breakdown:
                        </p>
                        {Object.entries(previewData.stats).map(
                          ([status, count]) => (
                            <span
                              key={status}
                              className="inline-block bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded mr-1 mb-1"
                            >
                              {status}: {count}
                            </span>
                          )
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </DrawerBody>

              <DrawerFooter>
                <Button color="danger" variant="bordered" onPress={onClose}>
                  Cancel
                </Button>
                <Button
                  color="primary"
                  onPress={handleExport}
                  disabled={loading || previewData.total === 0}
                  startContent={
                    loading ? <Spinner size="sm" color="white" /> : null
                  }
                >
                  {loading
                    ? "Exporting..."
                    : `Export ${previewData.total} Records`}
                </Button>
              </DrawerFooter>
            </>
          )}
        </DrawerContent>
      </Drawer>
    </>
  );
};

export default ExportDrawer;
