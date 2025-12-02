"use client";
import React, { useMemo, useRef, useState, useEffect } from "react";
import SignaturePad from "react-signature-pad-wrapper";
import { toast } from "sonner";

const SignatureUpload = ({
  onChange,
  height = 200,
  penColor = "#000000",
  className = "",
  folderName = "signatures",
  value,
}) => {
  const sigRef = useRef(null);
  const [penWidth, setPenWidth] = useState(2);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);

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

  const options = useMemo(
    () => ({
      backgroundColor: "rgb(255,255,255)",
      penColor,
      minWidth: penWidth,
      maxWidth: penWidth,
    }),
    [penWidth, penColor]
  );

  // Load initial value (either a data URL or a remote URL) into the signature pad
  useEffect(() => {
    if (!sigRef.current) return;
    if (!value) return;

    const load = async () => {
      try {
        // If value already looks like a data URL, load directly
        if (typeof value === "string" && value.startsWith("data:")) {
          sigRef.current.fromDataURL(value);
          return;
        }

        // Otherwise try to fetch the image and convert to dataURL
        const res = await fetch(value);
        if (!res.ok) {
          console.warn("Failed to fetch signature URL:", res.status);
          return;
        }
        const blob = await res.blob();
        const reader = new FileReader();
        reader.onloadend = () => {
          const dataUrl = reader.result;
          if (typeof dataUrl === "string") {
            try {
              sigRef.current.fromDataURL(dataUrl);
            } catch (e) {
              // Some wrapper versions expose fromData instead; ignore if not available
              console.error("Error loading signature into pad:", e);
            }
          }
        };
        reader.readAsDataURL(blob);
      } catch (err) {
        console.error("Error loading signature value:", err);
      }
    };

    load();
    // only run when `value` changes
  }, [value]);

  const handleClear = () => {
    sigRef.current?.clear();
    onChange?.(null);
  };

  const handleUndo = () => {
    try {
      const data = sigRef.current?.toData();
      if (!data || data.length === 0) return;
      data.pop();
      sigRef.current.fromData(data);
    } catch (_) {}
  };

  const uploadAndSave = async () => {
    if (!sigRef.current) return;
    if (sigRef.current.isEmpty()) {
      onChange?.(null);
      return;
    }

    setUploading(true);
    setError(null);

    try {
      const dataUrl = sigRef.current.toDataURL("image/png");

      const response = await fetch("/api/upload/signature", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          signatureData: dataUrl,
          folderName: folderName,
          value,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Signature upload failed");
      }
      toast.success("Signature uploaded successfully");
      onChange?.(result.signature.url);
      if (value) {
        let res = await fetch("/api/upload?key=" + extractKeyFromUrl(value), {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
          },
        });
        console.log(res);
      }
    } catch (e) {
      console.error("Signature upload failed:", e);
      setError(e.message || "Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className={`w-full ${className}`}>
      <div className="flex items-center justify-end mb-2 gap-3">
        <button
          type="button"
          onClick={handleUndo}
          className="px-3 py-1 text-sm rounded border bg-default-50 hover:bg-default-100"
        >
          Undo
        </button>
        <button
          type="button"
          onClick={handleClear}
          className="px-3 py-1 text-sm rounded border bg-default-50 hover:bg-default-100"
        >
          Clear
        </button>
        <button
          type="button"
          onClick={uploadAndSave}
          disabled={uploading}
          className="px-3 py-1 text-sm rounded border bg-primary text-primary-foreground disabled:opacity-50"
        >
          {uploading ? "Uploading..." : "Save"}
        </button>
      </div>

      {error && <div className="text-sm text-red-500 mb-2">{error}</div>}

      <div className="border rounded-md bg-white">
        <SignaturePad
          ref={sigRef}
          options={options}
          canvasProps={{
            style: { width: "100%", height: `${height}px` },
          }}
        />
      </div>
    </div>
  );
};

export default SignatureUpload;
