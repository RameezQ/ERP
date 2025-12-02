import { useState, useCallback } from "react";
import { toast } from "sonner";

export const useShareDrive = () => {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Fetch files
  const fetchFiles = useCallback(async (filters = {}) => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams();
      if (filters.folder) params.append("folder", filters.folder);
      if (filters.visibility) params.append("visibility", filters.visibility);
      if (filters.search) params.append("search", filters.search);
      if (filters.tags) params.append("tags", filters.tags.join(","));

      const response = await fetch(`/api/share-drive?${params.toString()}`);
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to fetch files");
      }

      setFiles(result.data);
      return result.data;
    } catch (err) {
      console.error("Error fetching files:", err);
      setError(err.message);
      toast.error(err.message);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  // Upload file metadata after S3 upload
  const createFile = useCallback(async (fileData) => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch("/api/share-drive", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(fileData),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to create file");
      }

      setFiles((prev) => [result.data, ...prev]);
      toast.success("File uploaded successfully");
      return result.data;
    } catch (err) {
      console.error("Error creating file:", err);
      setError(err.message);
      toast.error(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  // Update file
  const updateFile = useCallback(async (id, updates) => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch("/api/share-drive", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id, ...updates }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to update file");
      }

      setFiles((prev) =>
        prev.map((file) => (file._id === id ? result.data : file))
      );
      toast.success("File updated successfully");
      return result.data;
    } catch (err) {
      console.error("Error updating file:", err);
      setError(err.message);
      toast.error(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  // Delete file
  const deleteFile = useCallback(async (id, fileKey) => {
    try {
      setLoading(true);
      setError(null);

      // First delete from S3
      const s3Response = await fetch(
        `/api/upload?key=${encodeURIComponent(fileKey)}`,
        {
          method: "DELETE",
        }
      );

      if (!s3Response.ok) {
        throw new Error("Failed to delete file from storage");
      }

      // Then delete from database
      const response = await fetch(`/api/share-drive?id=${id}`, {
        method: "DELETE",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to delete file");
      }

      setFiles((prev) => prev.filter((file) => file._id !== id));
      toast.success("File deleted successfully");
      return true;
    } catch (err) {
      console.error("Error deleting file:", err);
      setError(err.message);
      toast.error(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  // Toggle favorite
  const toggleFavorite = useCallback(
    async (id, currentStatus) => {
      try {
        return await updateFile(id, { isFavorite: !currentStatus });
      } catch (err) {
        console.error("Error toggling favorite:", err);
        throw err;
      }
    },
    [updateFile]
  );

  // Increment view count
  const incrementViews = useCallback(async (id) => {
    try {
      const response = await fetch("/api/share-drive", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id, $inc: { views: 1 } }),
      });

      if (response.ok) {
        const result = await response.json();
        // Update the file in the list
        setFiles((prev) =>
          prev.map((file) =>
            file._id === id ? { ...file, views: (file.views || 0) + 1 } : file
          )
        );
      } else {
        console.error("Failed to increment views");
      }
    } catch (err) {
      console.error("Error incrementing views:", err);
    }
  }, []);

  // Increment download count
  const incrementDownloads = useCallback(async (id) => {
    try {
      const response = await fetch("/api/share-drive", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id, $inc: { downloads: 1 } }),
      });

      if (response.ok) {
        const result = await response.json();
        // Update the file in the list
        setFiles((prev) =>
          prev.map((file) =>
            file._id === id
              ? { ...file, downloads: (file.downloads || 0) + 1 }
              : file
          )
        );
      } else {
        console.error("Failed to increment downloads");
      }
    } catch (err) {
      console.error("Error incrementing downloads:", err);
    }
  }, []);

  return {
    files,
    loading,
    error,
    fetchFiles,
    createFile,
    updateFile,
    deleteFile,
    toggleFavorite,
    incrementViews,
    incrementDownloads,
  };
};
