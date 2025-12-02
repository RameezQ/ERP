"use client";
import React, { useState, useEffect, useRef } from "react";
import { ImAttachment } from "react-icons/im";
import { BiTrash } from "react-icons/bi";
import {
  FileSpreadsheet,
  FileText,
  Download,
  Loader,
  LucideImage,
} from "lucide-react";
import Image from "next/image";

const UploadNode = ({
  name,
  label,
  folderName = "",
  designType = "full",
  accept = "image/*,application/pdf",
  maxSize = 20,
  maxFiles = 2,
  initialValues = [],
  updateFiles = () => {},
  query = "",
  title = "Click to upload multiple files",
}) => {
  const [uploadedFiles, setUploadedFiles] = useState(initialValues);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(null);
  const [previewFile, setPreviewFile] = useState(null);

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

      setUploadedFiles((prev) => [...prev, result.file]);
    } catch (error) {
      console.error("Upload Error:", error);
      setUploadError(`Upload failed: ${error.message}`);
    } finally {
      setUploading(false);
    }
  };

  const deleteFromServer = async (fileKey) => {
    setDeleteLoading(fileKey);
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

      setUploadedFiles((prev) => prev.filter((file) => file.key !== fileKey));
    } catch (error) {
      console.error("Delete Error:", error);
      alert("Failed to delete file. Please try again.");
    } finally {
      setDeleteLoading(null);
    }
  };

  // Handle File Selection & Upload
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

  return (
    <div className="col-span-full">
      <label className="block text-sm font-medium text-gray-900 mb-1">
        {label}
      </label>

      {uploadedFiles?.length < maxFiles && (
        <div
          className={`flex ${
            designType === "icon-only"
              ? "items-center justify-center cursor-pointer"
              : "flex-col items-center justify-center p-2 border-2 border-dashed border-blue-500 rounded-lg cursor-pointer"
          }`}
          onClick={() => document.getElementById(name)?.click()}
        >
          <input
            id={name}
            name={name}
            type="file"
            accept={accept}
            multiple
            onChange={handleFileChange}
            className="hidden"
          />
          {designType === "icon-only" ? (
            <span className="flex items-center justify-between gap-2 text-gray-700 font-medium">
              <ImAttachment className="text-xl text-blue-500" />
              <span className="truncate">{title}</span>
            </span>
          ) : (
            <div className="flex flex-col items-center justify-center text-center">
              <LucideImage className="mx-auto text-blue-500" size={32} />
              <p className="mt-2 text-sm text-gray-600">
                {title} (Max {maxFiles})
              </p>
            </div>
          )}
        </div>
      )}

      {uploading && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-40 z-50">
          <div className="bg-white rounded-lg p-6 flex flex-col items-center gap-2 shadow-lg">
            <Loader className="animate-spin text-blue-500" size={32} />
            <span className="text-blue-600 font-medium">Uploading...</span>
          </div>
        </div>
      )}
      {uploadError && (
        <p className="text-sm text-red-600 mt-2">{uploadError}</p>
      )}

      <div className="mt-1">
        {uploadedFiles.map((file) => (
          <div
            key={file.key}
            className="flex items-center justify-between text-sm bg-gray-100 px-4 py-2 rounded mb-2"
          >
            <div className="flex items-center gap-2">
              {file.type?.startsWith("image/") ? (
                <Image
                  height={8}
                  width={8}
                  src={file.url}
                  alt={file.name}
                  className="h-8 w-8 object-cover rounded cursor-pointer"
                  onClick={() => setPreviewFile(file)}
                />
              ) : file.type === "application/pdf" ? (
                <FileText
                  className="text-red-500 h-8 w-8 cursor-pointer"
                  onClick={() => setPreviewFile(file)}
                />
              ) : file.type ===
                  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" ||
                file.name.endsWith(".xlsx") ? (
                <FileSpreadsheet
                  className="text-green-500 h-8 w-8 cursor-pointer"
                  onClick={() => setPreviewFile(file)}
                />
              ) : (
                <Download
                  className="text-blue-500 h-8 w-8 cursor-pointer"
                  onClick={() => setPreviewFile(file)}
                />
              )}
              <span className="truncate w-40">{file.name}</span>
            </div>
            <button
              onClick={() => {
                const keyToDelete = file?.key || extractKeyFromUrl(file?.url);
                if (keyToDelete) {
                  deleteFromServer(keyToDelete);
                } else {
                  // If no key can be determined, filter out this file locally
                  setUploadedFiles((prev) => prev.filter((f) => f !== file));
                }
              }}
              className="text-red-600"
              disabled={
                deleteLoading === (file?.key || extractKeyFromUrl(file?.url))
              }
            >
              {deleteLoading === file.key ? (
                <Loader className="animate-spin text-blue-500" size={20} />
              ) : (
                <BiTrash size={20} />
              )}
            </button>
          </div>
        ))}
      </div>

      {previewFile && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-75 z-50 p-4">
          <div className="relative bg-white p-6 rounded-lg w-[90vw] max-w-4xl max-h-[90vh] flex flex-col ">
            <button
              className="absolute top-1  right-2 text-black text-xl"
              onClick={() => setPreviewFile(null)}
            >
              ✖
            </button>
            {previewFile?.type?.startsWith("image/") ? (
              <img
                height={80}
                width={90}
                src={previewFile.url}
                alt="Preview"
                className="w-full max-h-[80vh] object-contain"
              />
            ) : previewFile.type === "application/pdf" ? (
              <iframe
                src={previewFile.url}
                className="w-full h-[80vh] rounded-md"
              ></iframe>
            ) : (
              <a
                href={previewFile.url}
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

export default UploadNode;
