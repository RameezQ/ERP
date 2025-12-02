"use client";
import React from "react";
import {
  Pencil,
  Eye,
  Trash2,
  Filter,
  MessageSquare,
  Copy,
  Archive,
  Pause,
  Play,
  MoreHorizontal,
  FileText,
} from "lucide-react";
import {
  Skeleton,
  Spinner,
  Tooltip,
  Dropdown,
  DropdownTrigger,
  DropdownMenu,
  DropdownItem,
  Button,
} from "@heroui/react";
import { format } from "date-fns";
import { useAuth } from "@/lib/useAuth";

const FeedbackTable = ({
  data,
  onView,
  onEdit,
  loading,
  onDelete,
  onRespond,
  onClone,
  onArchive,
  onPause,
  onActivate,
}) => {
  const LoadingSkeleton = () => (
    <>
      {[...Array(5)].map((_, index) => (
        <tr key={index} className="border-b border-gray-100">
          <td className="px-6 py-4">
            <div className="flex items-center space-x-3">
              <Skeleton className="h-10 w-10 rounded-lg" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-40 rounded" />
                <Skeleton className="h-3 w-32 rounded" />
              </div>
            </div>
          </td>
          <td className="px-6 py-4">
            <Skeleton className="h-6 w-20 rounded-md" />
          </td>
          <td className="px-6 py-4">
            <div className="flex items-center space-x-2">
              <Skeleton className="h-6 w-6 rounded-full" />
              <Skeleton className="h-4 w-16 rounded" />
            </div>
          </td>
          <td className="px-6 py-4">
            <div className="flex items-center space-x-2">
              <Skeleton className="h-6 w-6 rounded-full" />
              <Skeleton className="h-4 w-20 rounded" />
            </div>
          </td>
          <td className="px-6 py-4">
            <div className="space-y-1">
              <Skeleton className="h-4 w-24 rounded" />
              <Skeleton className="h-3 w-16 rounded" />
            </div>
          </td>
          <td className="px-6 py-4">
            <Skeleton className="h-6 w-16 rounded-full" />
          </td>
          <td className="px-6 py-4">
            <div className="flex items-center justify-center space-x-1">
              <Skeleton className="h-8 w-8 rounded-lg" />
              <Skeleton className="h-8 w-8 rounded-lg" />
              <Skeleton className="h-8 w-8 rounded-lg" />
              <Skeleton className="h-8 w-8 rounded-lg" />
            </div>
          </td>
        </tr>
      ))}
    </>
  );
  const { user, permissions } = useAuth();
  const myId = user?._id || user?.id;

  const getCreatedById = (feedback) => {
    const owner = feedback?.createdBy;
    if (!owner) return null;
    if (typeof owner === "object") return owner._id || owner.id || null;
    return owner;
  };

  const canEditFeedback = (feedback) => {
    const isCreator = Boolean(
      myId &&
        getCreatedById(feedback) &&
        String(myId) === String(getCreatedById(feedback))
    );
    const hasUpdatePermission = permissions?.hasPermission?.(
      "feedback-templates.edit"
    );
    return isCreator || hasUpdatePermission;
  };

  return (
    <div className="overflow-x-auto rounded-2xl shadow-lg border border-gray-200 bg-white">
      <table className="min-w-full text-sm text-left table-auto">
        <thead className="bg-gradient-to-r from-gray-50 to-gray-100 sticky top-0 z-10 shadow-sm">
          <tr>
            {[
              "Feedback Title",
              "Category",
              "Questions",
              "Submissions",
              // "Company Name",
              "Created Date",
              "Status",
              "Actions",
            ].map((head, idx) => (
              <th
                key={idx}
                className={`px-6 py-4 border-b border-gray-200 font-semibold text-gray-700 text-sm whitespace-nowrap
            ${head === "Actions" ? "text-center" : "text-left "}
          `}>
                {head}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {loading ? (
            <LoadingSkeleton />
          ) : data.length === 0 ? (
            <tr>
              <td colSpan="8" className="px-6 py-12 text-center">
                <div className="flex flex-col items-center justify-center space-y-3">
                  <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center">
                    <FileText className="w-8 h-8 text-gray-400" />
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-gray-900">
                      No Feedback Templates Found
                    </h3>
                    <p className="text-sm text-gray-500 mt-1">
                      Create your first feedback template to get started
                    </p>
                  </div>
                </div>
              </td>
            </tr>
          ) : (
            data?.map((feedback, index) => (
              <tr
                key={feedback._id || index}
                className="even:bg-gray-50/30 transition-all duration-200 hover:shadow-lg hover:bg-blue-50/50 hover:-translate-y-0.5 border-b border-gray-100">
                <td className="px-6 py-4 border-b border-gray-100">
                  <div className="flex items-start space-x-3">
                    <div className="flex-shrink-0">
                      <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                        <FileText className="w-5 h-5 text-blue-600" />
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-900 truncate">
                        {feedback.feedbackName || "Untitled Feedback"}
                      </p>
                      {feedback.description && (
                        <p className="text-xs text-gray-500 truncate mt-1">
                          {feedback.description}
                        </p>
                      )}
                    </div>
                  </div>
                </td>

                <td className="px-6 py-4 border-b border-gray-100">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium bg-gray-100 text-gray-800 capitalize">
                    {feedback.category || "General"}
                  </span>
                </td>

                <td className="px-6 py-4 border-b border-gray-100">
                  <div className="flex items-center space-x-2">
                    <span className="inline-flex items-center justify-center w-6 h-6 bg-green-100 text-green-600 rounded-full text-xs font-medium">
                      {feedback.questions?.length || 0}
                    </span>
                    <span className="text-sm text-gray-600">
                      Question
                      {(feedback.questions?.length || 0) !== 1 ? "s" : ""}
                    </span>
                  </div>
                </td>

                <td className="px-6 py-4 border-b border-gray-100">
                  <div className="flex items-center space-x-2">
                    <span className="inline-flex items-center justify-center w-6 h-6 bg-purple-100 text-purple-600 rounded-full text-xs font-medium">
                      {feedback.stats?.totalSubmissions || 0}
                    </span>
                    <span className="text-sm text-gray-600">
                      Response
                      {(feedback.stats?.totalSubmissions || 0) !== 1 ? "s" : ""}
                    </span>
                  </div>
                </td>
                {/* <td className="px-6 py-4 border-b border-gray-100">
                  <div className="flex items-center space-x-2">
                    <span className="inline-flex items-center justify-center w-6 h-6 bg-green-100 text-green-600 rounded-full text-xs font-medium">
                      {feedback.companyName || "-"}
                      {console.log(feedback,"Feedback All Details")}
                    </span>
                  </div>
                </td> */}
                <td className="px-6 py-4 border-b border-gray-100 whitespace-nowrap">
                  <div className="text-sm text-gray-900">
                    {feedback.createdAt
                      ? format(new Date(feedback.createdAt), "MMM dd, yyyy")
                      : "-"}
                  </div>
                  <div className="text-xs text-gray-500">
                    {feedback.createdAt
                      ? format(new Date(feedback.createdAt), "hh:mm a")
                      : ""}
                  </div>
                </td>

                <td className="px-6 py-4 border-b border-gray-100">
                  <span
                    className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold capitalize
                      ${
                        feedback.status === "active"
                          ? "bg-green-100 text-green-700 border border-green-200"
                          : feedback.status === "draft"
                          ? "bg-yellow-100 text-yellow-700 border border-yellow-200"
                          : feedback.status === "paused"
                          ? "bg-orange-100 text-orange-700 border border-orange-200"
                          : feedback.status === "archived"
                          ? "bg-gray-100 text-gray-700 border border-gray-200"
                          : feedback.status === "deleted"
                          ? "bg-red-100 text-red-700 border border-red-200"
                          : "bg-blue-100 text-blue-600 border border-blue-200"
                      }
                    `}>
                    {feedback.status || "draft"}
                  </span>
                </td>

                <td className="px-6 py-4 border-b border-gray-100 text-center">
                  <div className="flex items-center justify-center space-x-1">
                    {/* Primary Actions */}
                    {/* <Tooltip content="Respond to Feedback" placement="top">
                      <Button
                        isIconOnly
                        size="sm"
                        variant="light"
                        color="success"
                        className="hover:bg-green-100"
                        onClick={() => onRespond && onRespond(feedback)}
                      >
                        <MessageSquare size={16} />
                      </Button>
                    </Tooltip> */}

                    <Tooltip content="View Feedback" placement="top">
                      <Button
                        isIconOnly
                        size="sm"
                        variant="light"
                        color="primary"
                        className="hover:bg-blue-100"
                        onClick={() => onView(feedback)}>
                        <Eye size={16} />
                      </Button>
                    </Tooltip>

                    {canEditFeedback(feedback) && (
                      <Tooltip content="Edit Feedback" placement="top">
                        <Button
                          isIconOnly
                          size="sm"
                          variant="light"
                          color="warning"
                          className="hover:bg-yellow-100"
                          onPress={() => onEdit(feedback)}>
                          <Pencil size={16} />
                        </Button>
                      </Tooltip>
                    )}
                    <Tooltip content="Delete Feedback" placement="top">
                      <Button
                        isIconOnly
                        size="sm"
                        variant="light"
                        color="danger"
                        className="hover:bg-yellow-100"
                        onpress={() => onDelete && onDelete(feedback)}>
                        <Trash2 size={16} />
                      </Button>
                    </Tooltip>

                    {/* More Actions Dropdown */}
                    {/* <Dropdown placement="bottom-end">
                      <DropdownTrigger>
                        <Button
                          isIconOnly
                          size="sm"
                          variant="light"
                          className="hover:bg-gray-100">
                          <MoreHorizontal size={16} />
                        </Button>
                      </DropdownTrigger>
                      <DropdownMenu
                        aria-label="Feedback actions"
                        className="w-48">
                        <DropdownItem
                          key="clone"
                          startContent={<Copy size={16} />}
                          onClick={() => onClone && onClone(feedback)}
                          className="text-blue-600">
                          Clone Feedback
                        </DropdownItem>

                        {feedback.status === "active" && (
                          <DropdownItem
                            key="pause"
                            startContent={<Pause size={16} />}
                            onClick={() => onPause && onPause(feedback)}
                            className="text-orange-600">
                            Pause Feedback
                          </DropdownItem>
                        )}

                        {feedback.status === "paused" && (
                          <DropdownItem
                            key="activate"
                            startContent={<Play size={16} />}
                            onClick={() => onActivate && onActivate(feedback)}
                            className="text-green-600">
                            Activate Feedback
                          </DropdownItem>
                        )}

                        {(feedback.status === "active" ||
                          feedback.status === "paused") && (
                          <DropdownItem
                            key="archive"
                            startContent={<Archive size={16} />}
                            onClick={() => onArchive && onArchive(feedback)}
                            className="text-purple-600">
                            Archive Feedback
                          </DropdownItem>
                        )}
                        <Button
                          key="delete"
                          size="sm"
                          onpress={() => onDelete && onDelete(feedback)}
                          className="text-danger"
                          color="danger">
                          <Trash2 className="text-white" />
                        </Button>
                      </DropdownMenu>
                    </Dropdown> */}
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

export default FeedbackTable;
