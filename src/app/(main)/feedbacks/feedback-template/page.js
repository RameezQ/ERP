"use client";
import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ListLayout } from "@/components/layouts";
import { feedbackTemplateData } from "@/utils/metaData";
import { Plus } from "lucide-react";
import { useAuth } from "@/lib/useAuth";
import { motion } from "framer-motion";
import { toast } from "sonner";
import apiClient from "@/lib/api/apiClient";
import { Pagination, Select, SelectItem, Tooltip } from "@heroui/react";
import { useDebounce } from "@/hooks/useDebounce";
import InputField from "@/components/reports/InputFiled";
import CloneModal from "@/components/reports/CloneModal";
import IconButton from "@/components/ui/IconButton";
import FeedbackTable from "../../../../components/feedback/FeedbackTable";

const Page = () => {
  const [search, setSearch] = useState("");
  const router = useRouter();
  const handleEdit = (feedback) => {
    router.push(`/feedbacks/${feedback._id}`);
  };

  const handleRespond = (report) => {
    router.push(`/report/respond/${report._id}`);
  };
  const [query, setQuery] = useState(0);
  const { permissions } = useAuth();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState([]);
  const [totalPages, setTotalPages] = useState(0);
  const [cloneModalOpen, setCloneModalOpen] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const debouncedSearch = useDebounce(search, 500);
  const canCreate = permissions?.hasPermission?.("feedback-template.create");
  const handleRefresh = () => {
    setQuery((prev) => prev + 1);
  };

  const handlePageChange = (newPage) => {
    setPage(newPage);
  };

  const handlePageSizeChange = (newPageSize) => {
    setPageSize(parseInt(newPageSize));
    setPage(1);
  };
  const fetchData = async () => {
    setLoading(true);
    try {
      let params = {
        page,
        limit: pageSize,
        sortBy: "createdAt",
        sortOrder: "desc",
      };
      if (debouncedSearch.trim()) {
        params.search = debouncedSearch.trim();
      }
      const response = await apiClient.get("feedback-templates", { params });

      if (response.data.success) {
        const templates = (response.data.result || []).map((feedback) => ({
          ...feedback,
          reportName: feedback.feedbackName || feedback.reportName,
        }));
        setData(templates);
        setTotal(response.data.pagination?.totalCount || 0);
        setTotalPages(response.data.pagination?.totalPages || 0);
      } else {
        throw new Error(response.data.error || "Failed to fetch data");
      }
    } catch (error) {
      console.error("Fetch error:", error);
      toast.error("Failed to fetch feedback templates");
      setData([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [query, debouncedSearch, page, pageSize]);

  useEffect(() => {
    if (page !== 1) {
      setPage(1);
    }
  }, [debouncedSearch]);
  console.log(data, "feedback template data");
  //////For Delete
  const handleDelete = async (feedback) => {
    if (
      !confirm(
        `Are you sure you want to delete "${
          feedback.feedbackName || feedback.reportName || "this template"
        }"?`
      )
    ) {
      return;
    }

    try {
      const response = await apiClient.delete(
        "feedback-templates" + `?id=${feedback._id}`
      );

      if (response.data.success) {
        toast.success("Feedback template deleted successfully");
        handleRefresh();
      } else {
        toast.error(
          response.data.error || "Failed to delete feedback template"
        );
      }
    } catch (error) {
      console.error("Delete error:", error);
      toast.error("Something went wrong while deleting");
    }
  };

  // Clone report handler
  const handleClone = (feedback) => {
    setSelectedTemplate(feedback);
    setCloneModalOpen(true);
  };

  const handleConfirmClone = async (clonedData) => {
    try {
      const response = await apiClient.post("feedback-templates", clonedData);

      if (response.data.success) {
        toast.success("Feedback template cloned successfully");
        handleRefresh();
      } else {
        toast.error(response.data.error || "Failed to clone feedback template");
      }
    } catch (error) {
      console.error("Clone error:", error);
      toast.error("Something went wrong while cloning");
    }
  };

  // Archive report handler
  const handleArchive = async (feedback) => {
    if (
      !confirm(
        `Are you sure you want to archive "${
          feedback.feedbackName || feedback.reportName || "this template"
        }"?`
      )
    ) {
      return;
    }

    try {
      const response = await apiClient.put(
        `feedback-templates/${feedback._id}`,
        {
          status: "archived",
          archivedAt: new Date().toISOString(),
        }
      );

      if (response.data.success) {
        toast.success("Feedback template archived successfully");
        handleRefresh();
      } else {
        toast.error(
          response.data.error || "Failed to archive feedback template"
        );
      }
    } catch (error) {
      console.error("Archive error:", error);
      toast.error("Something went wrong while archiving");
    }
  };

  // Pause report handler
  const handlePause = async (feedback) => {
    try {
      const response = await apiClient.put(
        `feedback-templates/${feedback._id}`,
        {
          status: "paused",
        }
      );

      if (response.data.success) {
        toast.success("Feedback template paused successfully");
        handleRefresh();
      } else {
        toast.error(response.data.error || "Failed to pause feedback template");
      }
    } catch (error) {
      console.error("Pause error:", error);
      toast.error("Something went wrong while pausing");
    }
  };

  // Activate report handler
  const handleActivate = async (feedback) => {
    try {
      const response = await apiClient.put(
        `feedback-templates/${feedback._id}`,
        {
          status: "active",
          publishedAt: new Date().toISOString(),
        }
      );

      if (response.data.success) {
        toast.success("Feedback template activated successfully");
        handleRefresh();
      } else {
        toast.error(
          response.data.error || "Failed to activate feedback template"
        );
      }
    } catch (error) {
      console.error("Activate error:", error);
      toast.error("Something went wrong while activating");
    }
  };

  return (
    <ListLayout
      metaData={feedbackTemplateData}
      showBack={true}
      showHome={true}
      handleRefresh={handleRefresh}
      actions={
        <div className="flex gap-3 items-center">
          <InputField
            placeholder="Search feedback templates..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className=""
            size="sm"
            inputClass=""
            containerClass=""
          />
          <Select
            placeholder="Select"
            selectedKeys={[pageSize.toString()]}
            onChange={(e) => handlePageSizeChange(e.target.value)}
            size="sm"
            className="w-28 cursor-pointer"
            classNames={{
              trigger:
                "rounded-lg cursor-pointer border border-gray-300 bg-white h-[32px] hover:border-blue-400 focus:ring-2 focus:ring-blue-200 transition",
              value: "text-gray-700 text-sm",
              listbox: "rounded-lg shadow-md text-gray-800",
              item: "text-sm text-gray-600 hover:bg-blue-50 hover:text-blue-600 rounded-md px-2 py-1",
            }}>
            {["5", "10", "25", "50"].map((val) => (
              <SelectItem key={val} value={val}>
                {val}
              </SelectItem>
            ))}
          </Select>
          {canCreate && (
            <motion.a>
              <Tooltip content="Create Feedback Template" position="top">
                <IconButton size="sm">
                  <span
                    onClick={() =>
                      router.push("/feedbacks/feedback-template/add")
                    }>
                    <Plus />
                  </span>
                </IconButton>
              </Tooltip>
            </motion.a>
          )}
        </div>
      }>
      <div className="space-y-4">
        {/* Report Table */}
        <FeedbackTable
          query={query}
          loading={loading}
          data={data}
          onView={(feedback) => router.push(`/feedbacks/view/${feedback._id}`)}
          onEdit={handleEdit}
          onDelete={handleDelete}
          onRespond={handleRespond}
          onClone={handleClone}
          onArchive={handleArchive}
          onPause={handlePause}
          onActivate={handleActivate}
        />

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex justify-between items-center pt-4 border-t">
            <div className="text-sm text-gray-600">
              Showing {(page - 1) * pageSize + 1} to{" "}
              {Math.min(page * pageSize, total)} of {total} results
            </div>
            <Pagination
              total={totalPages}
              page={page}
              onChange={handlePageChange}
              showControls
              showShadow
              color="primary"
              size="sm"
              className=""
            />
          </div>
        )}

        {/* Empty State */}
        {!loading && data.length === 0 && (
          <div className="text-center py-8">
            <p className="text-gray-500">
              {search
                ? `No feedback templates found matching "${search}"`
                : "No feedback templates found"}
            </p>
          </div>
        )}
      </div>

      {/* Clone Modal */}
      <CloneModal
        isOpen={cloneModalOpen}
        onClose={() => {
          setCloneModalOpen(false);
          setSelectedTemplate(null);
        }}
        onClone={handleConfirmClone}
        template={selectedTemplate}
      />
    </ListLayout>
  );
};

export default Page;
