"use client";
import React, { useEffect, useMemo, useState } from "react";
import {
  Card,
  CardBody,
  Button,
  Tabs,
  Tab,
  Chip,
  Skeleton,
  Input,
  Select,
  SelectItem,
  Badge,
} from "@heroui/react";
import {
  Bell,
  CheckCircle,
  Info,
  AlertTriangle,
  XCircle,
  Check,
  ExternalLink,
  Search,
  Filter,
  Trash2,
  CheckCheck,
  Clock,
  MailOpen,
} from "lucide-react";
import { notificationsApi } from "@/lib/api/crudApi";
import { toast } from "sonner";
import { useSession } from "next-auth/react";
import { ListLayout } from "../layouts";
import { JournalEntriesMetaData, notificationsMetaData } from "@/utils/metaData";
import { Tooltip } from "flowbite-react";

const icons = {
  success: <CheckCircle className="text-green-500 w-6 h-6" />,
  info: <Info className="text-blue-500 w-6 h-6" />,
  warning: <AlertTriangle className="text-yellow-500 w-6 h-6" />,
  error: <XCircle className="text-red-500 w-6 h-6" />,
};

const typeColors = {
  success: "bg-green-50 border-green-200",
  info: "bg-blue-50 border-blue-200",
  warning: "bg-yellow-50 border-yellow-200",
  error: "bg-red-50 border-red-200",
};

const AllNotifications = () => {
  const { data: session } = useSession();
  const [loading, setLoading] = useState(true);
  const [list, setList] = useState([]);
  const [activeTab, setActiveTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [updating, setUpdating] = useState(new Set());
  const [deleting, setDeleting] = useState(new Set());
  const [querry, setquerry] = useState(0);

  const fetchNotifications = async (receiverId) => {
    if (!receiverId) return [];
    try {
      const data = await notificationsApi.getAll({
        receiver: receiverId,
        method: "in_app",
      });
      return data?.notifications || [];
    } catch (e) {
      console.warn("Failed to fetch notifications", e?.message || e);
      toast.error("Failed to load notifications");
      return [];
    }
  };

  useEffect(() => {
    const id = session?.user?.id || session?.user?._id;
    if (!id) return;
    setLoading(true);
    fetchNotifications(id)
      .then(setList)
      .catch(() => setList([]))
      .finally(() => setLoading(false));
  }, [session?.user?.id, session?.user?._id,querry]);

  const notifications = useMemo(() => list || [], [list]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const filteredNotifications = useMemo(() => {
    let filtered = notifications;

    // Filter by tab
    if (activeTab === "unread") {
      filtered = filtered.filter((n) => !n.isRead);
    } else if (activeTab === "read") {
      filtered = filtered.filter((n) => n.isRead);
    }

    // Filter by type
    if (typeFilter !== "all") {
      filtered = filtered.filter((n) => n.type === typeFilter);
    }

    // Filter by search
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (n) =>
          n.title?.toLowerCase().includes(query) ||
          n.message?.toLowerCase().includes(query)
      );
    }

    return filtered;
  }, [notifications, activeTab, typeFilter, searchQuery ,querry]);

  const markAsRead = async (id) => {
    if (!id) return;
    let alreadyUpdating = false;
    setUpdating((prev) => {
      if (prev.has(id)) {
        alreadyUpdating = true;
        return prev;
      }
      const next = new Set(prev);
      next.add(id);
      return next;
    });
    if (alreadyUpdating) return;

    const prev = list;
    setList((curr) =>
      curr.map((n) => (n._id === id ? { ...n, isRead: true } : n))
    );

    try {
      await notificationsApi.patch(id, { isRead: true });
      toast.success("Notification marked as read");
    } catch (e) {
      console.warn("Failed to mark notification as read", e);
      toast.error("Failed to update notification");
      setList(prev);
    } finally {
      setUpdating((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  const markAllAsRead = async () => {
    const unreadIds = notifications.filter((n) => !n.isRead).map((n) => n._id);
    if (unreadIds.length === 0) {
      toast.info("No unread notifications");
      return;
    }

    const prev = list;
    setList((curr) => curr.map((n) => ({ ...n, isRead: true })));

    try {
      await Promise.all(
        unreadIds.map((id) => notificationsApi.patch(id, { isRead: true }))
      );
      toast.success(`Marked ${unreadIds.length} notifications as read`);
    } catch (e) {
      console.warn("Failed to mark all as read", e);
      toast.error("Failed to mark all as read");
      setList(prev);
    }
  };

  const deleteNotification = async (id) => {
    if (!id || deleting.has(id)) return;

    setDeleting((prev) => new Set(prev).add(id));
    const prev = list;
    setList((curr) => curr.filter((n) => n._id !== id));

    try {
      await notificationsApi.delete(id);
      toast.success("Notification deleted");
    } catch (e) {
      console.warn("Failed to delete notification", e);
      toast.error("Failed to delete notification");
      setList(prev);
    } finally {
      setDeleting((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  const formatTime = (date) => {
    const now = new Date();
    const notifDate = new Date(date);
    const diffMs = now - notifDate;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins} minutes ago`;
    if (diffHours < 24) return `${diffHours} hours ago`;
    if (diffDays < 7) return `${diffDays} days ago`;
    return notifDate.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };
  const handleRefresh = () => {
    setquerry((prev) => prev + 1);
  };
  return (
    <ListLayout
      metaData={notificationsMetaData}
      showBack={true}
      showHome={true}
      handleRefresh={handleRefresh}
      actions={<div className="flex gap-3"></div>}
    >
      <div className="min-h-screen p-4 md:px-8">
        <div className="max-w-6xl mx-auto">
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <Card className="border-0 shadow-md hover:shadow-lg cursor-pointer">
              <CardBody className="flex flex-row items-center gap-3 p-4">
                <div className="p-3 bg-blue-100 rounded-lg">
                  <Bell className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">
                    {notifications.length}
                  </p>
                  <p className="text-xs text-gray-500">Total</p>
                </div>
              </CardBody>
            </Card>

            <Card className="border-0  shadow-md hover:shadow-lg cursor-pointer">
              <CardBody className="flex flex-row items-center gap-3 p-4">
                <div className="p-3 bg-orange-100 rounded-lg">
                  <MailOpen className="w-5 h-5 text-orange-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">
                    {unreadCount}
                  </p>
                  <p className="text-xs text-gray-500">Unread</p>
                </div>
              </CardBody>
            </Card>

            <Card className="border-0  shadow-md hover:shadow-lg cursor-pointer">
              <CardBody className="flex flex-row items-center gap-3 p-4">
                <div className="p-3 bg-green-100 rounded-lg">
                  <CheckCircle className="w-5 h-5 text-green-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">
                    {notifications.length - unreadCount}
                  </p>
                  <p className="text-xs text-gray-500">Read</p>
                </div>
              </CardBody>
            </Card>

            <Card className="border-0  shadow-md hover:shadow-lg cursor-pointer">
              <CardBody className="flex flex-row items-center gap-3 p-4">
                <div className="p-3 bg-purple-100 rounded-lg">
                  <Clock className="w-5 h-5 text-purple-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">
                    {
                      notifications.filter(
                        (n) =>
                          new Date() - new Date(n.createdAt) <
                          24 * 60 * 60 * 1000
                      ).length
                    }
                  </p>
                  <p className="text-xs text-gray-500">Today</p>
                </div>
              </CardBody>
            </Card>
          </div>

          {/* Filters and Search */}
          <Card className="border-0 shadow-sm mb-6">
            <CardBody className="p-4">
              <div className="flex flex-col md:flex-row gap-4">
                <Input
                  placeholder="Search notifications..."
                  variant="bordered"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  startContent={<Search className="w-4 h-4 text-gray-400" />}
                  className="flex-1"
                  isClearable
                  onClear={() => setSearchQuery("")}
                />
                <Select
                  placeholder="Filter by type"
                  variant="bordered"
                  selectedKeys={[typeFilter]}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  startContent={<Filter className="w-4 h-4" />}
                  className="w-full md:w-48"
                >
                  <SelectItem key="all" value="all">
                    All Types
                  </SelectItem>
                  <SelectItem key="info" value="info">
                    Info
                  </SelectItem>
                  <SelectItem key="success" value="success">
                    Success
                  </SelectItem>
                  <SelectItem key="warning" value="warning">
                    Warning
                  </SelectItem>
                  <SelectItem key="error" value="error">
                    Error
                  </SelectItem>
                </Select>
              </div>
            </CardBody>
          </Card>

          {/* Tabs and Notifications */}
          <Card className="border-0 shadow-sm">
            <CardBody className="p-0">
              {/* Tabs */}
              <div className="px-6 pt-6">
                <Tabs
                  selectedKey={activeTab}
                  onSelectionChange={setActiveTab}
                  variant="underlined"
                  classNames={{
                    tabList: "w-full",
                  }}
                >
                  <Tab
                    key="all"
                    title={
                      <div className="flex items-center gap-2">
                        <span>All</span>
                        <Chip size="sm" variant="flat">
                          {notifications.length}
                        </Chip>
                      </div>
                    }
                  />
                  <Tab
                    key="unread"
                    title={
                      <div className="flex items-center gap-2">
                        <span>Unread</span>
                        {unreadCount > 0 && (
                          <Chip size="sm" color="danger" variant="flat">
                            {unreadCount}
                          </Chip>
                        )}
                      </div>
                    }
                  />
                  <Tab
                    key="read"
                    title={
                      <div className="flex items-center gap-2">
                        <span>Read</span>
                        <Chip size="sm" variant="flat">
                          {notifications.length - unreadCount}
                        </Chip>
                      </div>
                    }
                  />
                </Tabs>
              </div>

              {/* Notifications List */}
              <div className="p-6">
                {loading ? (
                  <div className="space-y-4">
                    {[...Array(5)].map((_, i) => (
                      <Card key={i} className="border border-gray-200">
                        <CardBody className="p-4">
                          <div className="flex gap-4">
                            <Skeleton className="w-12 h-12 rounded-lg" />
                            <div className="flex-1 space-y-2">
                              <Skeleton className="h-4 w-3/4 rounded" />
                              <Skeleton className="h-3 w-full rounded" />
                              <Skeleton className="h-3 w-1/2 rounded" />
                            </div>
                          </div>
                        </CardBody>
                      </Card>
                    ))}
                  </div>
                ) : filteredNotifications.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16">
                    <div className="p-4 bg-gray-100 rounded-full mb-4">
                      <Bell className="w-12 h-12 text-gray-400" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      {searchQuery || typeFilter !== "all"
                        ? "No notifications found"
                        : activeTab === "unread"
                        ? "No unread notifications"
                        : activeTab === "read"
                        ? "No read notifications"
                        : "No notifications yet"}
                    </h3>
                    <p className="text-sm text-gray-500">
                      {searchQuery || typeFilter !== "all"
                        ? "Try adjusting your filters"
                        : activeTab === "unread"
                        ? "You're all caught up!"
                        : "Notifications will appear here when you receive them"}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredNotifications.map((n) => {
                      const senderName =
                        n?.sender?.name ||
                        [n?.sender?.firstName, n?.sender?.lastName]
                          .filter(Boolean)
                          .join(" ") ||
                        "System";

                      return (
                        <Card
                          key={n._id}
                          className={`border border-gray-200  hover:shadow-md ${
                            !n.isRead ? "border-l-4 border-l-primary" : ""
                          }`}
                        >
                          <CardBody className="p-0">
                            <div className="flex items-start gap-4 py-4 px-6">
                              {/* Icon */}
                              <div
                                className={`flex-shrink-0 p-3 rounded-xl border ${
                                  typeColors[n.type] || typeColors.info
                                }`}
                              >
                                {icons[n.type] || icons.info}
                              </div>

                              {/* Content */}
                              <div className="flex-1 min-w-0">
                                <div className="flex justify-between gap-2 mb-2">
                                  <h3 className="font-semibold text-base text-gray-900 break-words">
                                    {n.title}
                                  </h3>
                                  <div className=" ">
                                    {!n.isRead && (
                                      <Badge
                                        content="New"
                                        color="success"
                                        className="text-white bg-green-500 border-none"
                                        size="sm"
                                      />
                                    )}
                                  </div>
                                </div>

                                <p className="text-sm text-gray-600 mb-3 break-words whitespace-pre-line">
                                  {n.message}
                                </p>

                                {/* Footer */}
                                <div className="flex items-center justify-between gap-4">
                                  <div className="flex items-center gap-3 text-xs text-gray-500">
                                    <span className="font-medium">
                                      From: {senderName}
                                    </span>
                                    <span>•</span>
                                    <span className="flex items-center gap-1">
                                      <Clock className="w-3 h-3" />
                                      {formatTime(n.createdAt)}
                                    </span>
                                  </div>

                                  <div className="flex items-center gap-2">
                                    {n.link && (
                                      <Button
                                        as="a"
                                        href={n.link}
                                        size="sm"
                                        variant="flat"
                                        color="primary"
                                        startContent={
                                          <ExternalLink className="w-3 h-3" />
                                        }
                                      >
                                        View
                                      </Button>
                                    )}
                                    {!n.isRead && (
                                      <Button
                                        size="sm"
                                        variant="flat"
                                        color="success"
                                        isLoading={updating.has(n._id)}
                                        onPress={() => markAsRead(n._id)}
                                        startContent={
                                          !updating.has(n._id) && (
                                            <Check className="w-3 h-3" />
                                          )
                                        }
                                      >
                                        Mark read
                                      </Button>
                                    )}

                                     <Tooltip content="Delete Notification">
                                    <Button
                                      size="sm"
                                      variant="flat"
                                      color="danger"
                                      isIconOnly
                                      isLoading={deleting.has(n._id)}
                                      onPress={() => deleteNotification(n._id)}
                                    >
                                      {!deleting.has(n._id) && (
                                       
                                        <Trash2 className="w-3 h-3" />
                                      )}
                                    </Button>
                                      </Tooltip>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </CardBody>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </div>
            </CardBody>
          </Card>
        </div>
      </div>
    </ListLayout>
  );
};

export default AllNotifications;
