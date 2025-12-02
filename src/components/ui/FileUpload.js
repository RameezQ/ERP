"use client";
import React, { useState, useEffect, useRef } from "react";
import {
  Paperclip,
  Trash2,
  FileImage,
  FileText,
  FileDown,
  FileSpreadsheet,
  UploadCloud,
  X,
  Loader2,
} from "lucide-react";
import { DndContext, closestCenter } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";
import Image from "next/image";

const FileUpload = ({
  name,
  label,
  folderName = "GMS",
  designType = "full",
  accept = "image/*,application/pdf",
  maxSize = 20,
  maxFiles = 1,
  initialValues = [],
  updateFiles = () => {},
  query = "",
  title = "Click to upload multiple files",
  showList = true,
}) => {
  const [uploadedFiles, setUploadedFiles] = useState(initialValues);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(null);
  const [previewFile, setPreviewFile] = useState(null);
  const fileInputRef = useRef();

  useEffect(() => {
    setUploadedFiles(initialValues);
  }, [query]);

  // Helper function to extract S3 key from URL
  const extractKeyFromUrl = (url) => {
    if (!url) return null;
    try {
      // For S3 URLs like: https://bucket-name.s3.region.amazonaws.com/folder/filename
      const urlObj = new URL(url);
      const pathname = urlObj.pathname;
      // Remove leading slash to get the key
      return pathname.startsWith("/") ? pathname.substring(1) : pathname;
    } catch (error) {
      console.error("Error extracting key from URL:", error);
      return null;
    }
  };

  const uploadToServer = async (file) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("folderName", folderName);

    try {
      setUploading(true);
      setUploadError(null);

      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Upload failed");
      }

      const updatedFiles = [...uploadedFiles, result.file];
      setUploadedFiles(updatedFiles);
      updateFiles(updatedFiles, "upload");
    } catch (error) {
      console.error("Upload Error:", error);
      setUploadError(`Upload failed: ${error.message}`);
    } finally {
      setUploading(false);
    }
  };

  const deleteFromServer = async (file, event) => {
    // Stop event propagation to prevent triggering parent handlers
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }

    let fileKey;
    if (file?.key) {
      fileKey = file.key;
      setDeleteLoading(file?.key);
    } else if (file.url) {
      fileKey = extractKeyFromUrl(file.url);
      setDeleteLoading(file?.url);
    }

    try {
      const response = await fetch(
        `/api/upload?key=${encodeURIComponent(fileKey)}`,
        {
          method: "DELETE",
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Delete failed");
      }

      // Fix: Use file.url instead of undefined 'url' variable
      const updatedFiles = uploadedFiles.filter((f) => f.url !== file.url);
      setUploadedFiles(updatedFiles);
      updateFiles(updatedFiles, "delete");

      // No success message for deletion - silent delete is better UX
    } catch (error) {
      console.error("Delete Error:", error);
      alert("Failed to delete file. Please try again.");
    } finally {
      setDeleteLoading(null);
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > maxSize * 1024 * 1024) {
      alert(`File size exceeds ${maxSize}MB. Please upload a smaller file.`);
      return;
    }

    await uploadToServer(file);
  };

  useEffect(() => {
    updateFiles(uploadedFiles);
  }, [uploadedFiles]);

  // Helper function to format file size
  const formatFileSize = (bytes) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };
  // console.log(uploadedFiles);
  return (
    <div className={`${designType === "round" ? "" : "col-span-full"}`}>
      {designType !== "round" && (
        <label className="block text-sm font-medium text-gray-900 mb-1">
          {label}
        </label>
      )}

      {uploadedFiles.length < maxFiles && (
        <label
          className={`flex ${
            designType === "icon-only"
              ? "items-center justify-center cursor-pointer"
              : designType === "round"
              ? "items-center justify-center cursor-pointer w-full h-full absolute inset-0 bg-black bg-opacity-50 rounded-full opacity-0 hover:opacity-100 transition-opacity"
              : "flex-col items-center justify-center p-2 border-2 border-dashed border-blue-500 rounded-lg cursor-pointer"
          }`}
          htmlFor={name}
        >
          <input
            ref={fileInputRef}
            id={name}
            name={name}
            type="file"
            accept={accept}
            multiple
            onChange={handleFileChange}
            className="hidden"
          />
          {designType === "icon-only" ? (
            <span className="flex items-center gap-2 text-gray-700 font-medium">
              <Paperclip className="text-blue-500 w-5 h-5" />
              <span>{title}</span>
            </span>
          ) : designType === "round" ? (
            <div className="flex flex-col items-center justify-center text-center text-white">
              <UploadCloud className="w-6 h-6" />
              <p className="mt-1 text-xs font-medium">Upload</p>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center text-center">
              <UploadCloud className="w-8 h-8 text-blue-500" />
              <p className="mt-2 text-sm text-gray-600">
                {title} (Max {maxFiles})
              </p>
            </div>
          )}
        </label>
      )}

      {/* Delete button for round design when files are uploaded */}
      {designType === "round" && uploadedFiles.length > 0 && (
        <div className="absolute -top-2 -right-2">
          <button
            type="button"
            onClick={async (e) => {
              e.preventDefault();
              e.stopPropagation();

              // Delete from server and let deleteFromServer handle state updates
              const fileToDelete = uploadedFiles[0];
              if (fileToDelete?.key) {
                await deleteFromServer(fileToDelete, e);
              } else if (fileToDelete?.url) {
                await deleteFromServer(fileToDelete, e);
              } else {
                // If no key can be extracted, just clear local state
                setUploadedFiles([]);
                updateFiles([], "delete");
              }
            }}
            className="bg-red-500 hover:bg-red-600 text-white p-1.5 rounded-full shadow-lg transition-colors duration-200 z-10"
            title="Remove uploaded file"
            disabled={deleteLoading}
          >
            {deleteLoading ? (
              <Loader2 className="animate-spin w-3 h-3" />
            ) : (
              <X className="w-3 h-3" />
            )}
          </button>
        </div>
      )}

      {uploading && <p className="text-sm text-blue-600 mt-2">Uploading...</p>}
      {uploadError && (
        <p className="text-sm text-red-600 mt-2">{uploadError}</p>
      )}

      {showList && designType !== "round" && (
        <div className="mt-1">
          {uploadedFiles.length > 0 &&
            uploadedFiles?.map((file) => (
              <div
                key={file.key}
                className="flex items-center justify-between text-sm bg-gray-100 px-4 py-2 rounded mb-2"
              >
                <div className="flex items-center gap-2">
                  {file?.type?.startsWith("image/") ? (
                    <FileImage
                      className="text-blue-500 w-6 h-6 cursor-pointer"
                      onClick={() => setPreviewFile(file)}
                    />
                  ) : file?.type === "application/pdf" ? (
                    <FileText
                      className="text-red-500 w-6 h-6 cursor-pointer"
                      onClick={() => setPreviewFile(file)}
                    />
                  ) : file?.type?.includes("spreadsheet") ||
                    file?.name?.endsWith(".xlsx") ? (
                    <FileSpreadsheet
                      className="text-green-500 w-6 h-6 cursor-pointer"
                      onClick={() => setPreviewFile(file)}
                    />
                  ) : (
                    <FileDown
                      className="text-blue-500 w-6 h-6 cursor-pointer"
                      onClick={() => setPreviewFile(file)}
                    />
                  )}
                  <div className="flex flex-col">
                    <span className="truncate w-40 font-medium">
                      {file?.name}
                    </span>
                    {file?.size && (
                      <span className="text-xs text-gray-500">
                        {formatFileSize(file?.size)}
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (file.key) {
                      await deleteFromServer(file, e);
                    } else if (file?.url) {
                      await deleteFromServer(file, e);
                    } else {
                      const updatedFiles = uploadedFiles.filter(
                        (f) => f !== file
                      );
                      setUploadedFiles(updatedFiles);
                      updateFiles(updatedFiles, "delete");
                    }
                  }}
                  className="text-red-600"
                  disabled={
                    deleteLoading ===
                    (file?.key || extractKeyFromUrl(file?.url))
                  }
                >
                  {deleteLoading ===
                  (file?.key || extractKeyFromUrl(file?.url)) ? (
                    <Loader2 className="animate-spin text-blue-500 w-4 h-4" />
                  ) : (
                    <Trash2 size={20} />
                  )}
                </button>
              </div>
            ))}
        </div>
      )}

      {previewFile && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-75 z-50 p-4">
          <div className="relative bg-white p-6 rounded-lg w-[90vw] max-w-4xl max-h-[90vh] flex flex-col">
            <button
              className="absolute top-1 right-2 text-black text-xl"
              onClick={() => setPreviewFile(null)}
            >
              <X />
            </button>
            {previewFile?.type?.startsWith("image/") ? (
              <img
                height={80}
                width={80}
                src={previewFile.url}
                alt="Preview Image"
                className="w-full max-h-[80vh] object-contain"
              />
            ) : previewFile?.type === "application/pdf" ? (
              <iframe
                src={previewFile?.url}
                className="w-full h-[80vh] rounded-md"
              ></iframe>
            ) : (
              <a
                href={previewFile?.url}
                download
                className="block text-blue-500 text-lg font-semibold text-center"
              >
                Download File
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default FileUpload;
