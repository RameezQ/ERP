"use client";
import { FileUpload, PrimaryButton, SecButton } from "@/components/ui";
import { ListLayout } from "@/components/layouts";
import { Formik } from "formik";
import {
  Loader2,
  Upload,
  XCircle,
  Download,
  FileText,
  CheckCircle,
} from "lucide-react";
import React, { useState } from "react";
import { toast } from "sonner";
import * as XLSX from "xlsx";
import moment from "moment";

const AttendanceUploadMetaData = {
  title: "Upload Attendance",
  description: "Import attendance records from Excel files",
};

const Page = () => {
  const [uploading, setUploading] = useState(false);
  const [uploadResults, setUploadResults] = useState(null);

  const downloadSampleFile = () => {
    const sampleData = [
      {
        empNo: "001",
        name: "John Doe",
        date: "2025-08-23",
        checkIn: "09:00",
        checkOut: "17:30",
        status: "present",
        totalHours: 8.5,
        overtimeHours: 0.5,
        lateMinutes: 0,
      },
      {
        empNo: "002",
        name: "Jane Smith",
        date: "2025-08-23",
        checkIn: "09:15",
        checkOut: "17:00",
        status: "late",
        totalHours: 7.75,
        lateMinutes: 15,
      },
      {
        empNo: "003",
        name: "Mike Johnson",
        date: "2025-08-23",
        checkIn: "--",
        checkOut: "--",
        status: "absent",
        totalHours: 0,
      },
    ];

    const ws = XLSX.utils.json_to_sheet(sampleData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Attendance");

    XLSX.writeFile(
      wb,
      `attendance_sample_${moment().format("YYYY-MM-DD")}.xlsx`
    );
    toast.success("Sample file downloaded!");
  };

  return (
    <ListLayout
      metaData={AttendanceUploadMetaData}
      showBack={true}
      showHome={true}
    >
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto px-4 py-8">
          {/* Upload Results */}
          {uploadResults && (
            <div className="bg-white rounded-lg shadow-md p-6 mb-8">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-800 flex items-center">
                  <CheckCircle className="w-5 h-5 mr-2 text-green-600" />
                  Upload Results
                </h3>
                <button
                  onClick={() => setUploadResults(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <XCircle className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center">
                  <p className="text-2xl font-bold text-green-600">
                    {uploadResults.total || 0}
                  </p>
                  <p className="text-sm text-gray-600">Total</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-blue-600">
                    {uploadResults.created || 0}
                  </p>
                  <p className="text-sm text-gray-600">Created</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-orange-600">
                    {uploadResults.updated || 0}
                  </p>
                  <p className="text-sm text-gray-600">Updated</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-red-600">
                    {uploadResults.errors || 0}
                  </p>
                  <p className="text-sm text-gray-600">Errors</p>
                </div>
              </div>

              {uploadResults.errorDetails &&
                uploadResults.errorDetails.length > 0 && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-3 mt-4">
                    <h4 className="text-sm font-medium text-red-800 mb-2">
                      Errors:
                    </h4>
                    <div className="space-y-1 max-h-40 overflow-y-auto">
                      {uploadResults.errorDetails
                        .slice(0, 10)
                        .map((error, index) => (
                          <div key={index} className="text-xs text-red-700">
                            <span className="font-medium">
                              Row {error.row}:
                            </span>
                            <span className="ml-2">{error.error}</span>
                          </div>
                        ))}
                    </div>
                  </div>
                )}
            </div>
          )}

          {/* Main Upload Card */}
          <div className="bg-white rounded-lg shadow-lg">
            <div className="border-b border-gray-200 px-6 py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Upload className="w-6 h-6 text-blue-600" />
                  <div>
                    <h2 className="text-xl font-semibold text-gray-800">
                      Import Attendance File
                    </h2>
                    <p className="text-sm text-gray-600">
                      Upload Excel files with employee attendance data
                    </p>
                  </div>
                </div>
                <SecButton
                  onClick={downloadSampleFile}
                  className="flex items-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  Download Sample
                </SecButton>
              </div>
            </div>

            <div className="p-6">
              <Formik
                initialValues={{ documentFile: null }}
                validate={(values) => {
                  const errors = {};
                  if (!values.documentFile) {
                    errors.documentFile = "Please select a file to upload";
                  }
                  return errors;
                }}
                onSubmit={async (values, { resetForm }) => {
                  if (!values.documentFile) return;

                  setUploading(true);
                  try {
                    const formData = new FormData();
                    formData.append("file", values.documentFile);

                    const res = await fetch("/api/attendance/upload", {
                      method: "POST",
                      body: formData,
                    });

                    const data = await res.json();

                    if (data.success) {
                      setUploadResults(data.result || data);
                      toast.success(
                        `✅ Uploaded ${
                          data.result?.total || data.count || 0
                        } attendance records`
                      );
                      resetForm();
                    } else {
                      toast.error(
                        `❌ Upload failed: ${data.message || data.error}`
                      );
                      if (data.result) {
                        setUploadResults(data.result);
                      }
                    }
                  } catch (err) {
                    console.error("Upload error:", err);
                    toast.error(`❌ Upload failed: ${err.message}`);
                  } finally {
                    setUploading(false);
                  }
                }}
              >
                {({ setFieldValue, handleSubmit, errors, values }) => (
                  <form onSubmit={handleSubmit} className="space-y-6">
                    <div>
                      <FileUpload
                        accept=".xlsx,.xls"
                        label="Upload your attendance file"
                        maxFiles={1}
                        updateFiles={(files) =>
                          setFieldValue("documentFile", files?.[0] || null)
                        }
                      />
                      {errors.documentFile && (
                        <p className="text-red-500 text-sm mt-1">
                          {errors.documentFile}
                        </p>
                      )}
                      <div className="mt-2">
                        <p className="text-xs text-gray-500">
                          Supported formats:{" "}
                          <span className="font-medium">.xlsx, .xls</span>
                        </p>
                      </div>
                    </div>

                    {values.documentFile && (
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                        <div className="flex items-center">
                          <FileText className="w-5 h-5 text-blue-600 mr-3" />
                          <div>
                            <p className="text-sm font-medium text-blue-800">
                              {values.documentFile.name}
                            </p>
                            <p className="text-xs text-blue-600">
                              {(values.documentFile.size / 1024).toFixed(2)} KB
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
                      <SecButton
                        type="button"
                        onClick={() => {
                          setFieldValue("documentFile", null);
                          setUploadResults(null);
                        }}
                        className="flex items-center gap-1"
                      >
                        <XCircle className="w-4 h-4" />
                        Clear
                      </SecButton>
                      <PrimaryButton
                        type="submit"
                        className="flex items-center gap-1"
                        disabled={uploading || !values.documentFile}
                      >
                        {uploading ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Upload className="w-4 h-4" />
                        )}
                        {uploading ? "Uploading..." : "Upload Attendance"}
                      </PrimaryButton>
                    </div>
                  </form>
                )}
              </Formik>
            </div>
          </div>
        </div>
      </div>
    </ListLayout>
  );
};

export default Page;
