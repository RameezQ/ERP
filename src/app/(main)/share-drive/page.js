"use client";
import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Upload,
  FolderOpen,
  Search,
  Grid,
  List,
  Filter,
  Star,
  Download,
  Trash2,
  Edit,
  Eye,
  Share2,
  Lock,
  Globe,
  MoreVertical,
  FileText,
  FileImage,
  FileVideo,
  FileArchive,
  File,
  Plus,
  X,
  Calendar,
  User,
  Tag,
  Check,
  ArrowLeft,
} from "lucide-react";
import {
  Button,
  Input,
  Card,
  CardBody,
  Dropdown,
  DropdownTrigger,
  DropdownMenu,
  DropdownItem,
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Chip,
  Tabs,
  Tab,
  Select,
  SelectItem,
  Textarea,
  Progress,
  Avatar,
  Badge,
  Tooltip,
} from "@heroui/react";
import { toast } from "sonner";
import { useShareDrive } from "@/hooks/useShareDrive";
import { useAuth } from "@/lib/useAuth";
import { ListLayout } from "@/components/layouts";
import SearchableEmployeeMultiSelect from "@/components/ui/SearchableEmployeeMultiSelect";
import ConfirmModal from "@/components/ui/ConfirmModal";

const ShareDrivePage = () => {
  const { user } = useAuth();
  const {
    files,
    loading,
    fetchFiles,
    createFile,
    updateFile,
    deleteFile,
    toggleFavorite,
    incrementViews,
    incrementDownloads,
  } = useShareDrive();

  const [viewMode, setViewMode] = useState("grid");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFolder, setSelectedFolder] = useState("root");
  const [currentFolderData, setCurrentFolderData] = useState(null);
  const [selectedVisibility, setSelectedVisibility] = useState("");
  const [selectedTags, setSelectedTags] = useState([]);
  const [showUploadDrawer, setShowUploadDrawer] = useState(false);
  const [showEditDrawer, setShowEditDrawer] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showCreateFolderModal, setShowCreateFolderModal] = useState(false);
  const [folders, setFolders] = useState([]);
  const [folderHierarchy, setFolderHierarchy] = useState([]);
  const [loadingFolders, setLoadingFolders] = useState(false);
  const [showDeleteFolderModal, setShowDeleteFolderModal] = useState(false);
  const [deletingFolder, setDeletingFolder] = useState(null);
  const [deletingFile, setDeletingFile] = useState(null);
  const [viewingFile, setViewingFile] = useState(null);
  const [sharingFile, setSharingFile] = useState(null);
  const [editingFile, setEditingFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [selectedEmployees, setSelectedEmployees] = useState([]);
  const [editSelectedEmployees, setEditSelectedEmployees] = useState([]);
  const [sharePermission, setSharePermission] = useState("view");
  const [editSharePermission, setEditSharePermission] = useState("view");

  // Upload form state
  const [uploadForm, setUploadForm] = useState({
    name: "",
    description: "",
    folder: "root",
    visibility: "private",
    tags: [],
    sharedWith: [],
    expiryDate: "",
  });

  // Folder form state
  const [folderForm, setFolderForm] = useState({
    name: "",
    description: "",
    color: "#3B82F6",
    visibility: "private",
  });

  const [selectedFile, setSelectedFile] = useState(null);

  useEffect(() => {
    loadFiles();
    loadFolders();
  }, [selectedFolder, selectedVisibility, searchQuery, selectedTags]);

  const loadFiles = async () => {
    await fetchFiles({
      folder: selectedFolder,
      visibility: selectedVisibility,
      search: searchQuery,
      tags: selectedTags,
    });
  };

  const loadFolders = async () => {
    try {
      setLoadingFolders(true);
      const parentId = selectedFolder === "root" ? "root" : selectedFolder;
      const response = await fetch(
        `/api/share-drive/folders?parentId=${parentId}`
      );
      const result = await response.json();

      if (result.success) {
        setFolders(result.data);
      }

      // Load current folder data if not root
      if (selectedFolder !== "root") {
        const folderResponse = await fetch(
          `/api/share-drive/folders/${selectedFolder}`
        );
        const folderResult = await folderResponse.json();
        if (folderResult.success) {
          setCurrentFolderData(folderResult.data);
        }
      } else {
        setCurrentFolderData(null);
      }
    } catch (error) {
      console.error("Error loading folders:", error);
    } finally {
      setLoadingFolders(false);
    }
  };

  // Handle folder creation
  const handleCreateFolder = async () => {
    if (!folderForm.name.trim()) {
      toast.error("Please enter a folder name");
      return;
    }

    try {
      const response = await fetch("/api/share-drive/folders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: folderForm.name,
          description: folderForm.description,
          color: folderForm.color,
          visibility: folderForm.visibility,
          parentFolder: selectedFolder === "root" ? null : selectedFolder,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to create folder");
      }

      toast.success("Folder created successfully");
      setShowCreateFolderModal(false);
      setFolderForm({
        name: "",
        description: "",
        color: "#3B82F6",
        visibility: "private",
      });
      loadFolders();
    } catch (error) {
      console.error("Error creating folder:", error);
      toast.error(error.message);
    }
  };

  // Handle folder navigation
  const handleFolderClick = (folderId) => {
    setSelectedFolder(folderId);
  };

  // Handle back navigation
  const handleBackClick = () => {
    if (currentFolderData?.parentFolder) {
      setSelectedFolder(currentFolderData.parentFolder._id);
    } else {
      setSelectedFolder("root");
    }
  };

  // Handle folder delete (open modal)
  const handleDeleteFolder = (folder) => {
    setDeletingFolder(folder);
    setShowDeleteFolderModal(true);
  };

  const confirmDeleteFolder = async () => {
    if (!deletingFolder) return;

    try {
      const response = await fetch(
        `/api/share-drive/folders?id=${deletingFolder._id}`,
        {
          method: "DELETE",
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to delete folder");
      }

      toast.success("Folder deleted successfully");
      setShowDeleteFolderModal(false);
      setDeletingFolder(null);
      loadFolders();
    } catch (error) {
      console.error("Error deleting folder:", error);
      toast.error(error.message);
    }
  };

  // Get file icon based on type
  const getFileIcon = (fileType) => {
    if (fileType?.startsWith("image/")) return FileImage;
    if (fileType?.startsWith("video/")) return FileVideo;
    if (fileType?.includes("pdf")) return FileText;
    if (
      fileType?.includes("zip") ||
      fileType?.includes("rar") ||
      fileType?.includes("7z")
    )
      return FileArchive;
    return File;
  };

  // Format file size
  const formatFileSize = (bytes) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
  };

  // Extract clean S3 key from URL or corrupted key
  const extractCleanKey = (keyOrUrl) => {
    if (!keyOrUrl) return null;

    try {
      // If it's a full URL, extract the path
      if (keyOrUrl.startsWith("http")) {
        const url = new URL(keyOrUrl);
        // Remove leading slash and decode
        return decodeURIComponent(url.pathname.substring(1));
      }

      // If it contains special characters that look like auth tokens, clean it
      // Take only the part before any authentication signature
      const parts = keyOrUrl.split(/[?#]/);
      return parts[0];
    } catch (error) {
      console.error("Error extracting key:", error);
      return keyOrUrl;
    }
  };

  // Handle file upload to S3
  const handleFileUpload = async (file) => {
    if (!file) return null;

    const formData = new FormData();
    formData.append("file", file);
    formData.append("folderName", "share-drive");

    try {
      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Upload failed");
      }

      return result.file;
    } catch (error) {
      console.error("Upload Error:", error);
      throw error;
    }
  };

  // Handle upload submit
  const handleUploadSubmit = async () => {
    if (!selectedFile) {
      toast.error("Please select a file");
      return;
    }

    if (!uploadForm.name.trim()) {
      toast.error("Please enter a file name");
      return;
    }

    try {
      setUploading(true);
      setUploadProgress(30);

      // Upload to S3
      const s3File = await handleFileUpload(selectedFile);
      setUploadProgress(70);

      // Save metadata to database
      await createFile({
        name: uploadForm.name,
        description: uploadForm.description,
        fileUrl: s3File.url,
        fileKey: s3File.key,
        fileType: s3File.type,
        fileSize: s3File.size,
        folder: uploadForm.folder,
        visibility: uploadForm.visibility,
        tags: uploadForm.tags,
        sharedWith: uploadForm.sharedWith,
        expiryDate: uploadForm.expiryDate || null,
      });

      setUploadProgress(100);
      // setShowUploadModal(false);
      resetUploadForm();
      setSelectedFile(null);
    } catch (error) {
      console.error("Upload error:", error);
      toast.error("Failed to upload file");
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const resetUploadForm = () => {
    setUploadForm({
      name: "",
      description: "",
      folder: selectedFolder,
      visibility: "private",
      tags: [],
      sharedWith: [],
      expiryDate: "",
    });
    setSelectedEmployees([]);
    setSharePermission("view");
  };

  // Handle file edit
  const handleEditFile = async () => {
    try {
      await updateFile(editingFile._id, {
        name: editingFile.name,
        description: editingFile.description,
        visibility: editingFile.visibility,
        tags: editingFile.tags,
        folder: editingFile.folder,
        sharedWith: editingFile.sharedWith,
      });
      setShowEditDrawer(false);
      setEditingFile(null);
      setEditSelectedEmployees([]);
      setEditSharePermission("view");
    } catch (error) {
      console.error("Edit error:", error);
    }
  };

  // Handle file delete
  const handleDeleteFile = async (file) => {
    setDeletingFile(file);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!deletingFile) return;

    try {
      // Clean the fileKey to remove any URL or auth signatures
      const cleanKey = extractCleanKey(deletingFile.fileKey);
      await deleteFile(deletingFile._id, cleanKey);
      setShowDeleteModal(false);
      setDeletingFile(null);
    } catch (error) {
      console.error("Delete error:", error);
    }
  };

  // Handle file download
  const handleDownload = async (file) => {
    try {
      await incrementDownloads(file._id);
      window.open(file.fileUrl, "_blank");
    } catch (error) {
      console.error("Download error:", error);
    }
  };

  // Handle file preview
  const handlePreview = async (file) => {
    try {
      await incrementViews(file._id);
      setViewingFile(file);
      setShowViewModal(true);
    } catch (error) {
      console.error("Preview error:", error);
    }
  };

  // Handle share file
  const handleShareFile = (file) => {
    setSharingFile(file);
    setShowShareModal(true);
  };

  // Handle employee selection change
  const handleEmployeeSelectionChange = (employees) => {
    setSelectedEmployees(employees);

    // Convert employees to sharedWith format
    const sharedWith = employees.map((emp) => ({
      userId: emp._id || emp.id,
      email: emp.email,
      name: `${emp.firstName} ${emp.lastName || ""}`,
      permission: sharePermission,
    }));

    setUploadForm((prev) => ({
      ...prev,
      sharedWith: sharedWith,
    }));
  };

  // Handle employee selection change for edit
  const handleEditEmployeeSelectionChange = (employees) => {
    setEditSelectedEmployees(employees);

    // Convert employees to sharedWith format
    const sharedWith = employees.map((emp) => ({
      userId: emp._id || emp.id,
      email: emp.email,
      name: `${emp.firstName} ${emp.lastName || ""}`,
      permission: editSharePermission,
    }));

    setEditingFile((prev) => ({
      ...prev,
      sharedWith: sharedWith,
    }));
  };

  // Update permission for all selected employees in edit
  const updateEditSharePermission = (newPermission) => {
    setEditSharePermission(newPermission);

    // Update permission for all shared users
    setEditingFile((prev) => ({
      ...prev,
      sharedWith: prev.sharedWith.map((share) => ({
        ...share,
        permission: newPermission,
      })),
    }));
  };
  const updateSharePermission = (newPermission) => {
    setSharePermission(newPermission);

    // Update permission for all shared users
    setUploadForm((prev) => ({
      ...prev,
      sharedWith: prev.sharedWith.map((share) => ({
        ...share,
        permission: newPermission,
      })),
    }));
  };

  const filteredFiles = files.filter((file) => {
    if (
      searchQuery &&
      !file.name.toLowerCase().includes(searchQuery.toLowerCase())
    ) {
      return false;
    }
    return true;
  });
  console.log(viewingFile);
  return (
    <ListLayout
      title="Share Drive"
      showBack={false}
      showHome={true}
      actions={
        <div className="flex gap-2">
          <Button
            color="default"
            variant="bordered"
            startContent={<FolderOpen size={18} />}
            onPress={() => setShowCreateFolderModal(true)}
          >
            New Folder
          </Button>
          <Button
            color="primary"
            startContent={<Plus size={18} />}
            onPress={() => {
              setUploadForm((prev) => ({
                ...prev,
                folder: selectedFolder,
              }));
              setShowUploadDrawer(true);
            }}
          >
            Upload File
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Navigation Card with Folder Details */}
        <Card className="shadow-sm bg-gradient-to-r from-primary/5 to-primary/10">
          <CardBody className="p-4">
            <div className="flex items-center justify-between">
              {/* Left: Navigation */}
              <div className="flex items-center gap-3">
                {selectedFolder !== "root" && currentFolderData && (
                  <Button
                    size="sm"
                    variant="flat"
                    color="primary"
                    startContent={<ArrowLeft size={16} />}
                    onPress={handleBackClick}
                  >
                    Back
                  </Button>
                )}
                <div className="flex items-center gap-2 text-sm">
                  <FolderOpen
                    size={20}
                    className={currentFolderData ? "" : "text-primary"}
                    style={
                      currentFolderData
                        ? { color: currentFolderData.color }
                        : {}
                    }
                  />
                  <span className="font-semibold text-gray-700">
                    {currentFolderData ? currentFolderData.name : "Root Folder"}
                  </span>
                  {currentFolderData?.description && (
                    <>
                      <span className="text-gray-400">•</span>
                      <span className="text-gray-500 text-xs">
                        {currentFolderData.description}
                      </span>
                    </>
                  )}
                </div>
              </div>

              {/* Right: Folder Details */}
              {!loading && (folders.length > 0 || filteredFiles.length > 0) && (
                <div className="flex items-center gap-6">
                  <div className="flex items-center gap-2">
                    <FolderOpen size={18} className="text-primary" />
                    <span className="text-sm font-medium text-gray-700">
                      <span className="text-lg font-bold text-primary">
                        {folders.length}
                      </span>{" "}
                      {folders.length === 1 ? "Folder" : "Folders"}
                    </span>
                  </div>
                  <div className="h-6 w-px bg-gray-300" />
                  <div className="flex items-center gap-2">
                    <File size={18} className="text-blue-500" />
                    <span className="text-sm font-medium text-gray-700">
                      <span className="text-lg font-bold text-blue-500">
                        {filteredFiles.length}
                      </span>{" "}
                      {filteredFiles.length === 1 ? "File" : "Files"}
                    </span>
                  </div>
                  {filteredFiles.length > 0 && (
                    <>
                      <div className="h-6 w-px bg-gray-300" />
                      <div className="flex items-center gap-2">
                        <Tag size={16} className="text-green-500" />
                        <span className="text-sm font-medium text-gray-700">
                          <span className="text-lg font-bold text-green-500">
                            {formatFileSize(
                              filteredFiles.reduce(
                                (acc, file) => acc + (file.fileSize || 0),
                                0
                              )
                            )}
                          </span>
                        </span>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </CardBody>
        </Card>

        {/* Filters and Search */}
        <Card className="shadow-sm">
          <CardBody className="p-4">
            <div className="flex flex-col md:flex-row gap-4">
              <Input
                placeholder="Search files..."
                startContent={<Search size={18} className="text-gray-400" />}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="md:w-96"
              />

              <Select
                placeholder="All Visibility"
                className="md:w-48"
                selectedKeys={selectedVisibility ? [selectedVisibility] : []}
                onSelectionChange={(keys) =>
                  setSelectedVisibility(Array.from(keys)[0] || "")
                }
              >
                <SelectItem key="" value="">
                  All Visibility
                </SelectItem>
                <SelectItem
                  key="public"
                  startContent={<Globe size={16} />}
                  value="public"
                >
                  Public
                </SelectItem>
                <SelectItem
                  key="private"
                  startContent={<Lock size={16} />}
                  value="private"
                >
                  Private
                </SelectItem>
              </Select>

              <div className="flex-1" />

              <div className="flex gap-2">
                <Button
                  isIconOnly
                  variant={viewMode === "grid" ? "solid" : "bordered"}
                  color={viewMode === "grid" ? "primary" : "default"}
                  onPress={() => setViewMode("grid")}
                >
                  <Grid size={18} />
                </Button>
                <Button
                  isIconOnly
                  variant={viewMode === "list" ? "solid" : "bordered"}
                  color={viewMode === "list" ? "primary" : "default"}
                  onPress={() => setViewMode("list")}
                >
                  <List size={18} />
                </Button>
              </div>
            </div>
          </CardBody>
        </Card>

        {/* Files Display */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {[...Array(8)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardBody className="p-4">
                  <div className="h-32 bg-gray-200 rounded mb-4" />
                  <div className="h-4 bg-gray-200 rounded mb-2" />
                  <div className="h-3 bg-gray-200 rounded w-2/3" />
                </CardBody>
              </Card>
            ))}
          </div>
        ) : filteredFiles.length === 0 ? (
          <Card className="shadow-sm">
            <CardBody className="p-12 ">
              <div className="text-center">
                <FolderOpen size={64} className="mx-auto text-gray-300 mb-4" />
                <h3 className="text-xl font-semibold text-gray-700 mb-2">
                  No files found
                </h3>
                <p className="text-gray-500 mb-6">
                  Upload your first file to get started
                </p>
                <Button
                  color="primary"
                  startContent={<Upload size={18} />}
                  onPress={() => setShowUploadDrawer(true)}
                >
                  Upload File
                </Button>
              </div>
            </CardBody>
          </Card>
        ) : viewMode === "grid" ? (
          <motion.div
            className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            {/* Folders */}
            {folders.map((folder) => (
              <motion.div
                key={folder._id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                whileHover={{ y: -5 }}
                transition={{ duration: 0.2 }}
              >
                <Card
                  className="hover:shadow-2xl transition-all duration-300 border border-gray-100 h-full cursor-pointer w-full"
                  isPressable
                  onPress={() => handleFolderClick(folder._id)}
                >
                  <CardBody className="p-0 ">
                    <div
                      className="relative p-6 rounded-t-lg "
                      style={{ backgroundColor: `${folder.color}20` }}
                    >
                      <div className="absolute top-3 right-3">
                        <Dropdown>
                          <DropdownTrigger>
                            <Button
                              isIconOnly
                              size="sm"
                              variant="light"
                              className="bg-white/80"
                              onPress={(e) => e.stopPropagation()}
                            >
                              <MoreVertical size={16} />
                            </Button>
                          </DropdownTrigger>
                          <DropdownMenu>
                            <DropdownItem
                              key="delete"
                              className="text-danger"
                              color="danger"
                              startContent={<Trash2 size={16} />}
                              onPress={(e) => {
                                handleDeleteFolder(folder);
                              }}
                            >
                              Delete
                            </DropdownItem>
                          </DropdownMenu>
                        </Dropdown>
                      </div>
                      <div className="flex justify-center ">
                        <div className="bg-white p-4 rounded-xl shadow-md">
                          <FolderOpen
                            size={48}
                            style={{ color: folder.color }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="p-4 space-y-3">
                      <h4 className="font-bold text-base mb-1 truncate text-gray-800 ">
                        {folder.name}
                      </h4>
                      {folder.description ? (
                        <p className="text-xs text-gray-500 line-clamp-2 min-h-[2rem]">
                          {folder.description}
                        </p>
                      ) : (
                        <p className="text-xs text-gray-400 italic min-h-[2rem]">
                          No description
                        </p>
                      )}
                      <div className="flex items-center justify-between text-xs text-gray-400 pt-2 border-t">
                        <span className="font-medium">Folder</span>
                        <Chip
                          size="sm"
                          variant="flat"
                          color={
                            folder.visibility === "public"
                              ? "success"
                              : "default"
                          }
                          startContent={
                            folder.visibility === "public" ? (
                              <Globe size={12} />
                            ) : (
                              <Lock size={12} />
                            )
                          }
                        >
                          {folder.visibility}
                        </Chip>
                      </div>
                    </div>
                  </CardBody>
                </Card>
              </motion.div>
            ))}

            {/* Files */}
            {filteredFiles.map((file) => {
              const FileIcon = getFileIcon(file.fileType);
              const isOwner =
                file.uploadedBy?._id === user?.id ||
                file.uploadedBy?.id === user?.id;

              return (
                <motion.div
                  key={file._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  whileHover={{ y: -5 }}
                  transition={{ duration: 0.2 }}
                >
                  <Card className="hover:shadow-2xl transition-all duration-300 border border-gray-100 h-full">
                    <CardBody className="p-0">
                      {/* Header with Icon */}
                      <div className="relative bg-gradient-to-br from-primary/10 to-primary/5 p-3 rounded-t-lg">
                        <Chip
                          size="sm"
                          variant="flat"
                          className="px-2"
                          color={
                            file.visibility === "public" ? "success" : "default"
                          }
                          startContent={
                            file.visibility === "public" ? (
                              <Globe size={12} />
                            ) : (
                              <Lock size={12} />
                            )
                          }
                        >
                          {file.visibility}
                        </Chip>
                        <div className="absolute top-2 right-3 flex gap-1">
                          <Button
                            isIconOnly
                            size="sm"
                            variant="light"
                            className="bg-white/80"
                            onPress={() =>
                              toggleFavorite(file._id, file.isFavorite)
                            }
                          >
                            <Star
                              size={16}
                              className={
                                file.isFavorite
                                  ? "fill-yellow-400 text-yellow-400"
                                  : "text-gray-400"
                              }
                            />
                          </Button>
                        </div>
                        <div className="flex justify-center">
                          <div className="bg-white p-4 rounded-xl shadow-md">
                            <FileIcon size={48} className="text-primary" />
                          </div>
                        </div>
                      </div>

                      {/* Content */}
                      <div className="p-4 space-y-3">
                        <Tooltip content={file.name}>
                          <h4 className="font-bold text-base mb-1 truncate text-gray-800">
                            {file.name}
                          </h4>
                        </Tooltip>

                        <div className="flex items-center justify-between text-xs text-gray-500">
                          <span className="font-medium">
                            {formatFileSize(file.fileSize)}
                          </span>
                          <span>
                            {new Date(file.createdAt).toLocaleDateString()}
                          </span>
                        </div>

                        {file.description && (
                          <p className="text-xs text-gray-600 line-clamp-2 min-h-[32px]">
                            {file.description}
                          </p>
                        )}

                        {/* Tags */}
                        {file.tags && file.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {file.tags.slice(0, 2).map((tag, idx) => (
                              <Chip
                                key={idx}
                                size="sm"
                                variant="flat"
                                color="primary"
                              >
                                {tag}
                              </Chip>
                            ))}
                            {file.tags.length > 2 && (
                              <Chip size="sm" variant="flat" color="default">
                                +{file.tags.length - 2}
                              </Chip>
                            )}
                          </div>
                        )}

                        {/* Stats */}
                        <div className="flex items-center justify-between pt-3 border-t">
                          <div className="flex items-center gap-3 text-xs text-gray-500">
                            <span className="flex items-center gap-1 hover:text-primary transition-colors">
                              <Eye size={14} />
                              {file.views || 0}
                            </span>
                            <span className="flex items-center gap-1 hover:text-primary transition-colors">
                              <Download size={14} />
                              {file.downloads || 0}
                            </span>
                            <span className="flex items-center gap-1 hover:text-primary transition-colors">
                              <Share2 size={14} />
                              {file?.sharedWith?.length || 0}
                            </span>
                          </div>
                          <Tooltip content={file.uploadedBy?.name || "Unknown"}>
                            <div className="text-xs border border-gray-200 py-1 px-2 bg-gray-200 rounded-full">
                              {file.uploadedBy?.name}
                              {console.log(file, "All uploaded files")}
                            </div>
                          </Tooltip>
                        </div>

                        {/* Action Buttons */}
                        <div className="grid grid-cols-3 gap-2 pt-2">
                          <Button
                            size="sm"
                            variant="flat"
                            color="primary"
                            startContent={<Eye size={14} />}
                            onPress={() => handlePreview(file)}
                            className="text-xs"
                          >
                            View
                          </Button>
                          <Button
                            size="sm"
                            variant="flat"
                            color="success"
                            startContent={<Download size={14} />}
                            onPress={() => handleDownload(file)}
                            className="text-xs"
                          >
                            Download
                          </Button>
                          <Dropdown>
                            <DropdownTrigger>
                              <Button size="sm" variant="flat" isIconOnly>
                                <MoreVertical size={14} />
                              </Button>
                            </DropdownTrigger>
                            <DropdownMenu aria-label="File actions">
                              {file.visibility === "private" && isOwner && (
                                <DropdownItem
                                  key="share"
                                  startContent={<Share2 size={16} />}
                                  onPress={() => handleShareFile(file)}
                                >
                                  Share
                                </DropdownItem>
                              )}
                              {isOwner && (
                                <DropdownItem
                                  key="edit"
                                  startContent={<Edit size={16} />}
                                  onPress={() => {
                                    setEditingFile({
                                      ...file,
                                      sharedWith: file.sharedWith || [],
                                    });
                                    // Set selected employees from sharedWith
                                    const employees = (
                                      file.sharedWith || []
                                    ).map((share) => ({
                                      _id: share.userId?._id || share.userId,
                                      email: share.email,
                                      firstName:
                                        share.name?.split(" ")[0] ||
                                        share.email,
                                      lastName:
                                        share.name
                                          ?.split(" ")
                                          .slice(1)
                                          .join(" ") || "",
                                    }));
                                    setEditSelectedEmployees(employees);
                                    setEditSharePermission(
                                      file.sharedWith?.[0]?.permission || "view"
                                    );
                                    setShowEditDrawer(true);
                                  }}
                                >
                                  Edit
                                </DropdownItem>
                              )}
                              {isOwner && (
                                <DropdownItem
                                  key="delete"
                                  startContent={<Trash2 size={16} />}
                                  color="danger"
                                  className="text-danger"
                                  onPress={() => handleDeleteFile(file)}
                                >
                                  Delete
                                </DropdownItem>
                              )}
                            </DropdownMenu>
                          </Dropdown>
                        </div>
                      </div>
                    </CardBody>
                  </Card>
                </motion.div>
              );
            })}
          </motion.div>
        ) : (
          <Card className="shadow-sm">
            <CardBody className="p-0">
              <div className="divide-y">
                {filteredFiles.map((file) => {
                  const FileIcon = getFileIcon(file.fileType);
                  return (
                    <div
                      key={file._id}
                      className="p-4 hover:bg-gray-50 transition-colors flex items-center gap-4"
                    >
                      <FileIcon
                        size={32}
                        className="text-primary flex-shrink-0"
                      />

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-semibold text-sm truncate">
                            {file.name}
                          </h4>
                          <Chip
                            size="sm"
                            variant="flat"
                            color={
                              file.visibility === "public"
                                ? "success"
                                : "default"
                            }
                            startContent={
                              file.visibility === "public" ? (
                                <Globe size={12} />
                              ) : (
                                <Lock size={12} />
                              )
                            }
                          >
                            {file.visibility}
                          </Chip>
                        </div>
                        <p className="text-xs text-gray-500">
                          {formatFileSize(file.fileSize)} •{" "}
                          {file.uploadedBy?.name} •{" "}
                          {new Date(file.createdAt).toLocaleDateString()}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          isIconOnly
                          size="sm"
                          variant="light"
                          onPress={() =>
                            toggleFavorite(file._id, file.isFavorite)
                          }
                        >
                          <Star
                            size={16}
                            className={
                              file.isFavorite
                                ? "fill-yellow-400 text-yellow-400"
                                : ""
                            }
                          />
                        </Button>
                        <Button
                          isIconOnly
                          size="sm"
                          variant="light"
                          onPress={() => handlePreview(file)}
                        >
                          <Eye size={16} />
                        </Button>
                        <Button
                          isIconOnly
                          size="sm"
                          variant="light"
                          onPress={() => handleDownload(file)}
                        >
                          <Download size={16} />
                        </Button>
                        <Dropdown>
                          <DropdownTrigger>
                            <Button isIconOnly size="sm" variant="light">
                              <MoreVertical size={16} />
                            </Button>
                          </DropdownTrigger>
                          <DropdownMenu aria-label="File actions">
                            <DropdownItem
                              key="edit"
                              startContent={<Edit size={16} />}
                              onPress={() => {
                                setEditingFile({
                                  ...file,
                                  sharedWith: file.sharedWith || [],
                                });
                                // Set selected employees from sharedWith
                                const employees = (file.sharedWith || []).map(
                                  (share) => ({
                                    _id: share.userId?._id || share.userId,
                                    email: share.email,
                                    firstName:
                                      share.name?.split(" ")[0] || share.email,
                                    lastName:
                                      share.name
                                        ?.split(" ")
                                        .slice(1)
                                        .join(" ") || "",
                                  })
                                );
                                setEditSelectedEmployees(employees);
                                setEditSharePermission(
                                  file.sharedWith?.[0]?.permission || "view"
                                );
                                setShowEditDrawer(true);
                              }}
                            >
                              Edit
                            </DropdownItem>
                            <DropdownItem
                              key="delete"
                              startContent={<Trash2 size={16} />}
                              color="danger"
                              className="text-danger"
                              onPress={() => handleDeleteFile(file)}
                            >
                              Delete
                            </DropdownItem>
                          </DropdownMenu>
                        </Dropdown>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardBody>
          </Card>
        )}

        {/* Upload Drawer */}
        <AnimatePresence>
          {showUploadDrawer && (
            <>
              {/* Backdrop */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/50 z-40"
                onClick={() => {
                  setShowUploadDrawer(false);
                  resetUploadForm();
                  setSelectedFile(null);
                }}
              />

              {/* Drawer */}
              <motion.div
                initial={{ x: "100%" }}
                animate={{ x: 0 }}
                exit={{ x: "100%" }}
                transition={{ type: "spring", damping: 25, stiffness: 200 }}
                className="fixed right-0 top-0 h-full w-full md:w-[600px] bg-white shadow-2xl z-50 overflow-y-auto"
              >
                <div className="sticky top-0 bg-white border-b z-10 px-6 py-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-bold flex items-center gap-2">
                      <Upload size={24} className="text-primary" />
                      Upload New File
                    </h2>
                    <Button
                      isIconOnly
                      variant="light"
                      onPress={() => {
                        setShowUploadDrawer(false);
                        resetUploadForm();
                        setSelectedFile(null);
                      }}
                      isDisabled={uploading}
                    >
                      <X size={20} />
                    </Button>
                  </div>
                </div>

                <div className="p-6 space-y-6">
                  {/* File Picker */}
                  <div
                    className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-primary transition-colors cursor-pointer"
                    onClick={() =>
                      document.getElementById("file-input").click()
                    }
                  >
                    <input
                      id="file-input"
                      type="file"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files[0];
                        setSelectedFile(file);
                        if (file && !uploadForm.name) {
                          setUploadForm((prev) => ({
                            ...prev,
                            name: file.name,
                          }));
                        }
                      }}
                    />
                    {selectedFile ? (
                      <div>
                        <FileText
                          size={48}
                          className="mx-auto text-primary mb-2"
                        />
                        <p className="font-semibold">{selectedFile.name}</p>
                        <p className="text-sm text-gray-500">
                          {formatFileSize(selectedFile.size)}
                        </p>
                      </div>
                    ) : (
                      <div>
                        <Upload
                          size={48}
                          className="mx-auto text-gray-400 mb-2"
                        />
                        <p className="text-gray-600">
                          Click to select a file or drag and drop
                        </p>
                      </div>
                    )}
                  </div>

                  {/* File Details */}
                  <Input
                    label="File Name"
                    placeholder="Enter file name"
                    value={uploadForm.name}
                    onChange={(e) =>
                      setUploadForm((prev) => ({
                        ...prev,
                        name: e.target.value,
                      }))
                    }
                    isRequired
                  />

                  <Textarea
                    label="Description"
                    placeholder="Enter file description (optional)"
                    value={uploadForm.description}
                    onChange={(e) =>
                      setUploadForm((prev) => ({
                        ...prev,
                        description: e.target.value,
                      }))
                    }
                    minRows={3}
                  />

                  {/* Folder Location Info */}
                  <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <div className="flex items-center gap-2 text-sm">
                      <FolderOpen size={16} className="text-blue-600" />
                      <span className="font-medium text-gray-700">
                        Uploading to:
                      </span>
                      <span className="text-blue-600 font-semibold">
                        {uploadForm.folder === "root"
                          ? "Root Folder"
                          : currentFolderData?.name || "Selected Folder"}
                      </span>
                    </div>
                  </div>

                  <Select
                    label="Visibility"
                    placeholder="Select visibility"
                    selectedKeys={[uploadForm.visibility]}
                    onSelectionChange={(keys) =>
                      setUploadForm((prev) => ({
                        ...prev,
                        visibility: Array.from(keys)[0],
                      }))
                    }
                  >
                    <SelectItem
                      key="private"
                      startContent={<Lock size={16} />}
                      value="private"
                    >
                      Private - Only you and shared users can access
                    </SelectItem>
                    <SelectItem
                      key="public"
                      startContent={<Globe size={16} />}
                      value="public"
                    >
                      Public - Everyone in company can access
                    </SelectItem>
                  </Select>

                  {/* Share With Section - Only for Private Files */}
                  {uploadForm.visibility === "private" && (
                    <div className="space-y-3 p-4 border border-gray-200 rounded-lg bg-gray-50">
                      <div className="flex items-center gap-2 mb-2">
                        <Share2 size={16} className="text-primary" />
                        <span className="font-semibold text-sm">
                          Share With Specific Users
                        </span>
                      </div>

                      <SearchableEmployeeMultiSelect
                        selected={selectedEmployees}
                        onChange={handleEmployeeSelectionChange}
                        placeholder="Search employees to share with..."
                        className="w-full"
                      />

                      {selectedEmployees.length > 0 && (
                        <div className="flex items-center gap-2 pt-2">
                          <span className="text-sm text-gray-600">
                            Permission:
                          </span>
                          <Select
                            placeholder="Permission"
                            selectedKeys={[sharePermission]}
                            onSelectionChange={(keys) =>
                              updateSharePermission(Array.from(keys)[0])
                            }
                            size="sm"
                            className="w-40"
                          >
                            <SelectItem key="view" value="view">
                              View Only
                            </SelectItem>
                            <SelectItem key="download" value="download">
                              Download
                            </SelectItem>
                          </Select>
                        </div>
                      )}

                      {/* Display selected users with permissions */}
                      {uploadForm.sharedWith.length > 0 && (
                        <div className="space-y-2 mt-3 pt-3 border-t">
                          <p className="text-xs text-gray-600 font-medium">
                            {uploadForm.sharedWith.length} user(s) will have{" "}
                            <span className="text-primary">
                              {sharePermission}
                            </span>{" "}
                            access
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  <Input
                    label="Tags (comma separated)"
                    placeholder="e.g., important, document, report"
                    onChange={(e) => {
                      const tags = e.target.value
                        .split(",")
                        .map((tag) => tag.trim())
                        .filter((tag) => tag);
                      setUploadForm((prev) => ({ ...prev, tags }));
                    }}
                  />

                  {uploading && (
                    <Progress
                      value={uploadProgress}
                      color="primary"
                      className="w-full"
                    />
                  )}
                </div>

                <div className="sticky bottom-0 bg-white border-t p-6">
                  <div className="flex gap-3 justify-end">
                    <Button
                      variant="light"
                      onPress={() => {
                        setShowUploadDrawer(false);
                        resetUploadForm();
                        setSelectedFile(null);
                      }}
                      isDisabled={uploading}
                    >
                      Cancel
                    </Button>
                    <Button
                      color="primary"
                      onPress={handleUploadSubmit}
                      isLoading={uploading}
                      isDisabled={!selectedFile || !uploadForm.name.trim()}
                    >
                      Upload
                    </Button>
                  </div>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* Edit Drawer */}
        <AnimatePresence>
          {showEditDrawer && (
            <>
              {/* Backdrop */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/50 z-40"
                onClick={() => {
                  setShowEditDrawer(false);
                  setEditingFile(null);
                  setEditSelectedEmployees([]);
                  setEditSharePermission("view");
                }}
              />

              {/* Drawer */}
              <motion.div
                initial={{ x: "100%" }}
                animate={{ x: 0 }}
                exit={{ x: "100%" }}
                transition={{ type: "spring", damping: 25, stiffness: 200 }}
                className="fixed right-0 top-0 h-full w-full md:w-[600px] bg-white shadow-2xl z-50 overflow-y-auto"
              >
                <div className="sticky top-0 bg-white border-b z-10 px-6 py-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-bold flex items-center gap-2">
                      <Edit size={24} className="text-primary" />
                      Edit File Details
                    </h2>
                    <Button
                      isIconOnly
                      variant="light"
                      onPress={() => {
                        setShowEditDrawer(false);
                        setEditingFile(null);
                        setEditSelectedEmployees([]);
                        setEditSharePermission("view");
                      }}
                    >
                      <X size={20} />
                    </Button>
                  </div>
                </div>

                {editingFile && (
                  <div className="p-6 space-y-6">
                    <Input
                      label="File Name"
                      value={editingFile.name}
                      onChange={(e) =>
                        setEditingFile((prev) => ({
                          ...prev,
                          name: e.target.value,
                        }))
                      }
                    />

                    <Textarea
                      label="Description"
                      value={editingFile.description || ""}
                      onChange={(e) =>
                        setEditingFile((prev) => ({
                          ...prev,
                          description: e.target.value,
                        }))
                      }
                      minRows={3}
                    />

                    <Select
                      label="Visibility"
                      selectedKeys={[editingFile.visibility]}
                      onSelectionChange={(keys) =>
                        setEditingFile((prev) => ({
                          ...prev,
                          visibility: Array.from(keys)[0],
                        }))
                      }
                    >
                      <SelectItem
                        key="private"
                        startContent={<Lock size={16} />}
                        value="private"
                      >
                        Private - Only you and shared users can access
                      </SelectItem>
                      <SelectItem
                        key="public"
                        startContent={<Globe size={16} />}
                        value="public"
                      >
                        Public - Everyone in company can access
                      </SelectItem>
                    </Select>

                    {/* Share With Section - Only for Private Files */}
                    {editingFile.visibility === "private" && (
                      <div className="space-y-3 p-4 border border-gray-200 rounded-lg bg-gray-50">
                        <div className="flex items-center gap-2 mb-2">
                          <Share2 size={16} className="text-primary" />
                          <span className="font-semibold text-sm">
                            Share With Specific Users
                          </span>
                        </div>

                        <SearchableEmployeeMultiSelect
                          selected={editSelectedEmployees}
                          onChange={handleEditEmployeeSelectionChange}
                          placeholder="Search employees to share with..."
                          className="w-full"
                        />

                        {editSelectedEmployees.length > 0 && (
                          <div className="flex items-center gap-2 pt-2">
                            <span className="text-sm text-gray-600">
                              Permission:
                            </span>
                            <Select
                              placeholder="Permission"
                              selectedKeys={[editSharePermission]}
                              onSelectionChange={(keys) =>
                                updateEditSharePermission(Array.from(keys)[0])
                              }
                              size="sm"
                              className="w-40"
                            >
                              <SelectItem key="view" value="view">
                                View Only
                              </SelectItem>
                              <SelectItem key="download" value="download">
                                Download
                              </SelectItem>
                            </Select>
                          </div>
                        )}

                        {/* Display selected users with permissions */}
                        {editingFile.sharedWith &&
                          editingFile.sharedWith.length > 0 && (
                            <div className="space-y-2 mt-3 pt-3 border-t">
                              <p className="text-xs text-gray-600 font-medium">
                                {editingFile.sharedWith.length} user(s) will
                                have{" "}
                                <span className="text-primary">
                                  {editSharePermission}
                                </span>{" "}
                                access
                              </p>
                            </div>
                          )}
                      </div>
                    )}

                    <Input
                      label="Tags (comma separated)"
                      value={editingFile.tags?.join(", ") || ""}
                      onChange={(e) => {
                        const tags = e.target.value
                          .split(",")
                          .map((tag) => tag.trim())
                          .filter((tag) => tag);
                        setEditingFile((prev) => ({ ...prev, tags }));
                      }}
                    />
                  </div>
                )}

                <div className="sticky bottom-0 bg-white border-t p-6">
                  <div className="flex gap-3 justify-end">
                    <Button
                      variant="light"
                      onPress={() => {
                        setShowEditDrawer(false);
                        setEditingFile(null);
                        setEditSelectedEmployees([]);
                        setEditSharePermission("view");
                      }}
                    >
                      Cancel
                    </Button>
                    <Button color="primary" onPress={handleEditFile}>
                      Save Changes
                    </Button>
                  </div>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* Delete Confirmation Modal */}
        <ConfirmModal
          isOpen={showDeleteModal}
          onOpenChange={(open) => {
            if (!open) {
              setShowDeleteModal(false);
              setDeletingFile(null);
            } else {
              setShowDeleteModal(true);
            }
          }}
          onConfirm={confirmDelete}
          title="Delete File"
          message={
            deletingFile
              ? `Are you sure you want to delete "${deletingFile.name}"? This action cannot be undone.`
              : "Are you sure you want to delete this file? This action cannot be undone."
          }
          confirmText="Delete File"
          confirmColor="danger"
          icon={
            <div className="p-2 bg-danger-100 rounded-lg w-fit mx-auto">
              <Trash2 size={20} className="text-danger" />
            </div>
          }
        />
        {/* Delete Folder Confirmation Modal */}
        <ConfirmModal
          isOpen={showDeleteFolderModal}
          onOpenChange={(open) => {
            if (!open) {
              setShowDeleteFolderModal(false);
              setDeletingFolder(null);
            } else {
              setShowDeleteFolderModal(true);
            }
          }}
          onConfirm={confirmDeleteFolder}
          title="Delete Folder"
          message={
            deletingFolder
              ? `Are you sure you want to delete "${deletingFolder.name}"? This action cannot be undone.`
              : "Are you sure you want to delete this folder? This action cannot be undone."
          }
          confirmText="Delete Folder"
          confirmColor="danger"
          icon={
            <div className="p-2 bg-danger-100 rounded-lg w-fit mx-auto">
              <Trash2 size={20} className="text-danger" />
            </div>
          }
        />
        {/* View Modal */}
        <Modal
          isOpen={showViewModal}
          onClose={() => {
            setShowViewModal(false);
            setViewingFile(null);
          }}
          size="5xl"
          scrollBehavior="inside"
          classNames={{
            base: "max-h-[95vh]",
            body: "p-6",
          }}
        >
          <ModalContent>
            <ModalHeader className="flex flex-col gap-1 border-b pb-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {viewingFile && (
                    <>
                      {React.createElement(getFileIcon(viewingFile.fileType), {
                        size: 24,
                        className: "text-primary",
                      })}
                      <div>
                        <h3 className="text-lg font-bold">
                          {viewingFile.name}
                        </h3>
                        <p className="text-sm text-gray-500 font-normal">
                          {formatFileSize(viewingFile.fileSize)} • Uploaded by{" "}
                          {viewingFile.uploadedBy?.name || "Unknown"}
                        </p>
                      </div>
                    </>
                  )}
                </div>
                {viewingFile && (
                  <Chip
                    size="sm"
                    variant="flat"
                    className="px-2 bg-blue-100"
                    color={
                      viewingFile.visibility === "public"
                        ? "success"
                        : "default"
                    }
                    startContent={
                      viewingFile.visibility === "public" ? (
                        <Globe size={12} />
                      ) : (
                        <Lock size={12} />
                      )
                    }
                  >
                    {viewingFile.visibility}
                  </Chip>
                )}
              </div>
            </ModalHeader>
            <ModalBody>
              {viewingFile && (
                <div className="space-y-4">
                  {/* File Preview */}
                  <div className="bg-gray-50 rounded-lg p-8 flex items-center justify-center min-h-[400px]">
                    {viewingFile.fileType?.startsWith("image/") ? (
                      <img
                        src={viewingFile.fileUrl}
                        alt={viewingFile.name}
                        className="max-w-full max-h-[500px] object-contain rounded"
                      />
                    ) : viewingFile.fileType?.includes("pdf") ||
                      viewingFile.name?.toLowerCase().endsWith(".pdf") ? (
                      <iframe
                        src={viewingFile.fileUrl}
                        className="w-full h-[500px] rounded"
                        title={viewingFile.name}
                      />
                    ) : viewingFile.fileType?.includes("text/") ||
                      viewingFile.name?.toLowerCase().endsWith(".txt") ||
                      viewingFile.name?.toLowerCase().endsWith(".json") ||
                      viewingFile.name?.toLowerCase().endsWith(".xml") ||
                      viewingFile.name?.toLowerCase().endsWith(".csv") ? (
                      <iframe
                        src={viewingFile.fileUrl}
                        className="w-full h-[500px] rounded bg-white"
                        title={viewingFile.name}
                      />
                    ) : viewingFile.fileType?.includes("video/") ? (
                      <video
                        controls
                        className="max-w-full max-h-[500px] rounded"
                        src={viewingFile.fileUrl}
                      >
                        Your browser does not support the video tag.
                      </video>
                    ) : viewingFile.name?.toLowerCase().endsWith(".docx") ||
                      viewingFile.name?.toLowerCase().endsWith(".doc") ||
                      viewingFile.name?.toLowerCase().endsWith(".xlsx") ||
                      viewingFile.name?.toLowerCase().endsWith(".xls") ||
                      viewingFile.name?.toLowerCase().endsWith(".pptx") ||
                      viewingFile.name?.toLowerCase().endsWith(".ppt") ? (
                      <div className="text-center w-full">
                        <iframe
                          src={`https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(
                            viewingFile.fileUrl
                          )}`}
                          className="w-full h-[500px] rounded"
                          title={viewingFile.name}
                        />
                        <p className="text-xs text-gray-500 mt-2">
                          Preview powered by Microsoft Office Online
                        </p>
                      </div>
                    ) : (
                      <div className="text-center">
                        {React.createElement(
                          getFileIcon(viewingFile.fileType),
                          {
                            size: 96,
                            className: "mx-auto text-gray-300 mb-4",
                          }
                        )}
                        <p className="text-gray-600 mb-2 font-medium">
                          {viewingFile.name}
                        </p>
                        <p className="text-sm text-gray-500 mb-4">
                          Preview not available for this file type
                        </p>
                        <Button
                          color="primary"
                          startContent={<Download size={16} />}
                          onPress={() => handleDownload(viewingFile)}
                        >
                          Download to View
                        </Button>
                      </div>
                    )}
                  </div>

                  {/* File Details - Compact Two Column Layout */}
                  <div className="grid md:grid-cols-2 gap-4">
                    {/* Left Column - Basic Info */}
                    <Card>
                      <CardBody className="p-4 space-y-3">
                        <h4 className="font-semibold text-sm flex items-center gap-2">
                          <FileText size={16} className="text-primary" />
                          File Details
                        </h4>

                        <div className="space-y-2 text-sm">
                          <div className="flex items-center gap-2">
                            <Calendar size={14} className="text-gray-400" />
                            <span className="text-gray-600">
                              {new Date(
                                viewingFile.createdAt
                              ).toLocaleDateString()}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <Eye size={14} className="text-gray-400" />
                            <span className="text-gray-600">
                              {viewingFile.views || 0} views
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <Download size={14} className="text-gray-400" />
                            <span className="text-gray-600">
                              {viewingFile.downloads || 0} downloads
                            </span>
                          </div>
                        </div>

                        {viewingFile.description && (
                          <div className="pt-3 border-t">
                            <p className="text-xs text-gray-500 mb-1">
                              Description:
                            </p>
                            <p className="text-sm text-gray-700">
                              {viewingFile.description}
                            </p>
                          </div>
                        )}

                        {viewingFile.tags && viewingFile.tags.length > 0 && (
                          <div className="pt-3 border-t">
                            <p className="text-xs text-gray-500 mb-2">Tags:</p>
                            <div className="flex flex-wrap gap-1">
                              {viewingFile.tags.map((tag, idx) => (
                                <Chip
                                  key={idx}
                                  size="sm"
                                  variant="flat"
                                  color="primary"
                                  className="text-xs"
                                >
                                  {tag}
                                </Chip>
                              ))}
                            </div>
                          </div>
                        )}
                      </CardBody>
                    </Card>

                    {/* Right Column - Shared With */}
                    {viewingFile.visibility === "private" &&
                      viewingFile.sharedWith &&
                      viewingFile.sharedWith.length > 0 && (
                        <Card className="">
                          <CardBody className="p-4 ">
                            <h4 className="font-semibold text-sm flex items-center gap-2 mb-3">
                              <Share2 size={16} className="text-primary" />
                              Shared With ({viewingFile.sharedWith.length})
                            </h4>
                            <div className="space-y-2 max-h-[200px] overflow-y-auto">
                              {viewingFile.sharedWith.map((share, index) => {
                                const userName =
                                  share.userId?.displayName ||
                                  share.userId?.name ||
                                  share.name ||
                                  share.userId?.email ||
                                  share.email ||
                                  "Unknown User";
                                const userEmail =
                                  share.userId?.email || share.email;

                                return (
                                  <div
                                    key={share._id || index}
                                    className="flex items-center justify-between p-2 border border-blue-200 rounded-lg bg-blue-50"
                                  >
                                    <div className="flex items-center gap-2 min-w-0 flex-1">
                                      <Avatar
                                        size="sm"
                                        name={
                                          userName
                                            ? userName
                                                .trim()
                                                .charAt(0)
                                                .toUpperCase()
                                            : "?"
                                        }
                                        className="w-7 h-7 text-tiny flex-shrink-0"
                                      />
                                      <div className="min-w-0 flex-1">
                                        <p className="text-xs font-medium truncate ">
                                          {userName}
                                        </p>
                                        {userEmail &&
                                          userName !== userEmail && (
                                            <p className="text-xs text-gray-500 truncate ">
                                              {userEmail}
                                            </p>
                                          )}
                                      </div>
                                    </div>
                                    <Chip
                                      size="sm"
                                      variant="flat"
                                      color="primary"
                                      className="text-xs ml-2 flex-shrink-0"
                                    >
                                      {share.permission || "view"}
                                    </Chip>
                                  </div>
                                );
                              })}
                            </div>
                          </CardBody>
                        </Card>
                      )}
                  </div>
                </div>
              )}
            </ModalBody>
            <ModalFooter>
              <Button
                variant="light"
                onPress={() => {
                  setShowViewModal(false);
                  setViewingFile(null);
                }}
              >
                Close
              </Button>
              {viewingFile && (
                <Button
                  color="primary"
                  startContent={<Download size={16} />}
                  onPress={() => handleDownload(viewingFile)}
                >
                  Download
                </Button>
              )}
            </ModalFooter>
          </ModalContent>
        </Modal>

        {/* Share Modal */}
        <Modal
          isOpen={showShareModal}
          onClose={() => {
            setShowShareModal(false);
            setSharingFile(null);
          }}
          size="2xl"
        >
          <ModalContent>
            <ModalHeader>
              <div className="flex items-center gap-2">
                <Share2 size={20} className="text-primary" />
                Share File
              </div>
            </ModalHeader>
            <ModalBody>
              {sharingFile && (
                <div className="space-y-4">
                  <Card className="bg-gray-50">
                    <CardBody className="p-3">
                      <div className="flex items-center gap-3">
                        {React.createElement(
                          getFileIcon(sharingFile.fileType),
                          {
                            size: 32,
                            className: "text-primary",
                          }
                        )}
                        <div>
                          <p className="font-semibold">{sharingFile.name}</p>
                          <p className="text-xs text-gray-500">
                            {formatFileSize(sharingFile.fileSize)}
                          </p>
                        </div>
                      </div>
                    </CardBody>
                  </Card>

                  <div className="space-y-3">
                    <p className="text-sm text-gray-600">
                      Add users who can access this file
                    </p>

                    <SearchableEmployeeMultiSelect
                      selected={selectedEmployees}
                      onChange={handleEmployeeSelectionChange}
                      placeholder="Search employees to share with..."
                      className="w-full"
                    />

                    {selectedEmployees.length > 0 && (
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-gray-600">
                          Permission:
                        </span>
                        <Select
                          placeholder="Permission"
                          selectedKeys={[sharePermission]}
                          onSelectionChange={(keys) =>
                            updateSharePermission(Array.from(keys)[0])
                          }
                          className="w-40"
                          size="sm"
                        >
                          <SelectItem key="view" value="view">
                            View Only
                          </SelectItem>
                          <SelectItem key="download" value="download">
                            Download
                          </SelectItem>
                        </Select>
                      </div>
                    )}
                  </div>

                  {/* Current shared users */}
                  {sharingFile.sharedWith &&
                    sharingFile.sharedWith.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-sm font-semibold">Shared with:</p>
                        {sharingFile.sharedWith.map((share, index) => (
                          <div
                            key={index}
                            className="flex items-center justify-between p-3 border rounded-lg"
                          >
                            <div className="flex items-center gap-3">
                              <Avatar
                                size="sm"
                                name={share.userId?.name || share.email}
                              />
                              <div>
                                <p className="text-sm font-medium">
                                  {share.userId?.name || share.email}
                                </p>
                                <p className="text-xs text-gray-500">
                                  {share.userId?.email || ""}
                                </p>
                              </div>
                            </div>
                            <Chip size="sm" variant="flat" color="primary">
                              {share.permission}
                            </Chip>
                          </div>
                        ))}
                      </div>
                    )}
                </div>
              )}
            </ModalBody>
            <ModalFooter>
              <Button
                variant="light"
                onPress={() => {
                  setShowShareModal(false);
                  setSharingFile(null);
                }}
              >
                Close
              </Button>
              <Button
                color="primary"
                onPress={() => {
                  // TODO: Implement share update
                  toast.success("Share settings updated");
                  setShowShareModal(false);
                  setSharingFile(null);
                }}
              >
                Save Changes
              </Button>
            </ModalFooter>
          </ModalContent>
        </Modal>

        {/* Create Folder Modal */}
        <Modal
          isOpen={showCreateFolderModal}
          onClose={() => {
            setShowCreateFolderModal(false);
            setFolderForm({
              name: "",
              description: "",
              color: "#3B82F6",
              visibility: "private",
            });
          }}
          size="lg"
        >
          <ModalContent>
            <ModalHeader>
              <div className="flex items-center gap-2">
                <FolderOpen size={20} className="text-primary" />
                Create New Folder
              </div>
            </ModalHeader>
            <ModalBody>
              <div className="space-y-4">
                <Input
                  label="Folder Name"
                  placeholder="Enter folder name"
                  value={folderForm.name}
                  onChange={(e) =>
                    setFolderForm({ ...folderForm, name: e.target.value })
                  }
                  isRequired
                />

                <Textarea
                  label="Description"
                  placeholder="Enter folder description (optional)"
                  value={folderForm.description}
                  onChange={(e) =>
                    setFolderForm({
                      ...folderForm,
                      description: e.target.value,
                    })
                  }
                  minRows={3}
                />

                <Select
                  label="Visibility"
                  placeholder="Select visibility"
                  selectedKeys={[folderForm.visibility]}
                  onSelectionChange={(keys) =>
                    setFolderForm({
                      ...folderForm,
                      visibility: Array.from(keys)[0],
                    })
                  }
                >
                  <SelectItem
                    key="private"
                    value="private"
                    startContent={<Lock size={16} />}
                  >
                    Private
                  </SelectItem>
                  <SelectItem
                    key="public"
                    value="public"
                    startContent={<Globe size={16} />}
                  >
                    Public
                  </SelectItem>
                </Select>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Folder Color</label>
                  <div className="flex gap-2 flex-wrap">
                    {[
                      "#3B82F6",
                      "#10B981",
                      "#F59E0B",
                      "#EF4444",
                      "#8B5CF6",
                      "#EC4899",
                      "#06B6D4",
                      "#6366F1",
                    ].map((color) => (
                      <button
                        key={color}
                        type="button"
                        className={`w-10 h-10 rounded-lg border-2 transition-all ${
                          folderForm.color === color
                            ? "border-gray-800 scale-110"
                            : "border-gray-300"
                        }`}
                        style={{ backgroundColor: color }}
                        onClick={() => setFolderForm({ ...folderForm, color })}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </ModalBody>
            <ModalFooter>
              <Button
                variant="light"
                onPress={() => {
                  setShowCreateFolderModal(false);
                  setFolderForm({
                    name: "",
                    description: "",
                    color: "#3B82F6",
                    visibility: "private",
                  });
                }}
              >
                Cancel
              </Button>
              <Button
                color="primary"
                startContent={<FolderOpen size={16} />}
                onPress={handleCreateFolder}
              >
                Create Folder
              </Button>
            </ModalFooter>
          </ModalContent>
        </Modal>
      </div>
    </ListLayout>
  );
};

export default ShareDrivePage;
