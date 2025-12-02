"use client";
import { useEffect, useMemo, useState, useRef } from "react";
import {
  Bell,
  CheckCircle,
  Info,
  AlertTriangle,
  XCircle,
  Check,
  ExternalLink,
  X,
} from "lucide-react";
import {
  Card,
  CardBody,
  Button,
  Tabs,
  Tab,
  Badge,
  Divider,
  Chip,
  Tooltip,
} from "@heroui/react";
import { notificationsApi } from "@/lib/api/crudApi";
import { useRouter } from "next/navigation";

const icons = {
  success: <CheckCircle className="text-green-500 w-5 h-5" />,
  info: <Info className="text-blue-500 w-5 h-5" />,
  warning: <AlertTriangle className="text-yellow-500 w-5 h-5" />,
  error: <XCircle className="text-red-500 w-5 h-5" />,
};

const typeColors = {
  success: "bg-green-50 border-green-100",
  info: "bg-blue-50 border-blue-100",
  warning: "bg-yellow-50 border-yellow-100",
  error: "bg-red-50 border-red-100",
};

export default function NotificationDropdown({ currentUser }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [list, setList] = useState([]);
  const [updating, setUpdating] = useState(new Set());
  const [activeTab, setActiveTab] = useState("all");
  const router = useRouter();
  const dropdownRef = useRef(null);

  const fetchNotifications = async (receiverId) => {
    if (!receiverId) return [];
    try {
      const data = await notificationsApi.getAll({
        receiver: receiverId,
        // method: "in_app",
      });
      return data?.notifications || [];
    } catch (e) {
      console.warn("Failed to fetch notifications", e?.message || e);
      return [];
    }
  };

  const loadNotifications = async () => {
    const id = currentUser?.id || currentUser?._id;
    if (!id) return;
    setLoading(true);
    try {
      const notifications = await fetchNotifications(id);
      setList(notifications);
    } catch (error) {
      setList([]);
    } finally {
      setLoading(false);
    }
  };

  // Initial load
  useEffect(() => {
    loadNotifications();
  }, [currentUser?.id, currentUser?._id]);

  // Poll every minute
  useEffect(() => {
    const interval = setInterval(() => {
      loadNotifications();
    }, 60000); // 1 minute

    return () => clearInterval(interval);
  }, [currentUser?.id, currentUser?._id]);

  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [open]);

  const notifications = useMemo(() => list || [], [list]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const filteredNotifications = useMemo(() => {
    if (activeTab === "unread") {
      return notifications.filter((n) => !n.isRead);
    } else if (activeTab === "read") {
      return notifications.filter((n) => n.isRead);
    }
    return notifications;
  }, [notifications, activeTab]);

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
    } catch (e) {
      console.warn("Failed to mark notification as read", e);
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
    if (unreadIds.length === 0) return;

    const prev = list;
    setList((curr) => curr.map((n) => ({ ...n, isRead: true })));

    try {
      await Promise.all(
        unreadIds.map((id) => notificationsApi.patch(id, { isRead: true }))
      );
    } catch (e) {
      console.warn("Failed to mark all as read", e);
      setList(prev);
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
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return notifDate.toLocaleDateString();
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Button */}
      <Button
        isIconOnly
        variant="light"
        className="relative"
        onPress={() => setOpen(!open)}
      >
        <Bell className="w-6 h-6 text-gray-700" />
        {unreadCount > 0 && (
          <Badge
            content={unreadCount > 99 ? "99+" : unreadCount}
            color="danger"
            size="sm"
            className="absolute -top-2 border-none right-1"
          />
        )}
      </Button>

      {/* Dropdown */}
      {open && (
        <Card className="absolute right-0 mt-2 w-[500px] shadow-2xl z-50 border border-blue-200">
          <CardBody className="p-0">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-[#EEF4FF]">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">
                  Notifications
                </h3>
                <p className="text-xs text-gray-500">
                  {unreadCount > 0
                    ? `You have ${unreadCount} unread notification${
                        unreadCount > 1 ? "s" : ""
                      }`
                    : "All caught up!"}
                </p>
              </div>
              <div className="flex items-center gap-2 text-white">
                {unreadCount > 0 && (
                  <Button
                    size="sm"
                    variant="light"
                    color="primary"
                    onPress={markAllAsRead}
                    startContent={<Check className="w-4 h-4" />}
                  >
                    Mark all read
                  </Button>
                )}
                <Button
                  isIconOnly
                  size="sm"
                  variant="light"
                  onPress={() => setOpen(false)}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Tabs */}
            <div className="px-4 pt-3">
              <Tabs
                selectedKey={activeTab}
                onSelectionChange={setActiveTab}
                size="sm"
                variant="underlined"
                classNames={{
                  tabList: "w-full",
                  tab: "px-4",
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
            <div className="max-h-96 overflow-y-auto">
              {filteredNotifications.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 px-4">
                  <Bell className="w-12 h-12 text-gray-300 mb-3" />
                  <p className="text-gray-500 font-medium">
                    {activeTab === "unread"
                      ? "No unread notifications"
                      : activeTab === "read"
                      ? "No read notifications"
                      : "No notifications yet"}
                  </p>
                  <p className="text-xs text-gray-400 mt-1">
                    {activeTab === "unread"
                      ? "You're all caught up!"
                      : "Notifications will appear here"}
                  </p>
                </div>
              ) : (
                <div className="divide-y  divide-gray-200">
                  {filteredNotifications.map((n) => {
                    const senderName =
                      n?.sender?.name ||
                      [n?.sender?.firstName, n?.sender?.lastName]
                        .filter(Boolean)
                        .join(" ") ||
                      "System";
{console.log(filteredNotifications,"Al notification list")}
                    return (
                      <div
                        key={n._id}
                        onClick={(e) => {
                          // Mark as read when clicking on notification
                          if (!n.isRead && !updating.has(n._id)) {
                            markAsRead(n._id);
                          }
                        }}
                        className={`relative p-4 hover:bg-blue-100 cursor-pointer transition-colors ${
                          !n.isRead ? "bg-blue-50/30" : ""
                        }`}
                      >
                        {/* Unread Indicator */}
                        {!n.isRead && (
                          <div className="absolute left-2 top-1/2 -translate-y-1/2 w-2 h-2 bg-blue-500 rounded-full"></div>
                        )}

                        <div className="flex items-start gap-3 ml-2">
                          {/* Icon */}
                          <div
                            className={`flex-shrink-0 p-2 rounded-lg ${
                              typeColors[n.type] || typeColors.info
                            }`}
                          >
                            {icons[n.type] || icons.info}
                          </div>
                          {/* Content */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2 mb-1 ">
                              <h4 className="font-semibold text-sm text-gray-900 break-words">
                                {n.title} {" "}
                                {n.methods?.map((m) =>
                                  m == "email"
                                    ? "📧"
                                    : m == "in_app"
                                    ? "💬"
                                    : m == "whatsapp"
                                    ? "📱"
                                    : m == "sms"
                                    ? "📩"
                                    : ""
                                )}
                              </h4>
                              <span className="text-xs text-gray-400 whitespace-nowrap">
                                {formatTime(n.createdAt)}
                              </span>
                            </div>

                            <p className="text-sm text-gray-600 mb-2 break-words whitespace-pre-line">
                              {n.message}
                            </p>

                            {/* Footer */}
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 text-xs text-gray-500">
                                <span className="font-medium">
                                  <span className="text-gray-900">From:</span>{" "}
                                  {senderName}
                                </span>
                                {!n.isRead && (
                                  <Chip
                                    size="sm"
                                    color="primary"
                                    variant="flat"
                                    className="h-5"
                                  >
                                    New
                                  </Chip>
                                )}
                              </div>

                              {n.link && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation(); 
                                    if (!n.isRead && !updating.has(n._id)) {
                                      markAsRead(n._id);
                                    }
                                    router.push(n.link);
                                  }}
                                  className="flex items-center cursor-pointer gap-1 text-xs text-blue-600 hover:text-blue-700 font-medium hover:underline"
                                >
                                  View details
                                  <ExternalLink className="w-3 h-3" />
                                  {console.log(n,"notification link")}
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer */}
            {filteredNotifications.length > 0 && (
              <>
                <Divider />
                <div className="p-3 text-center">
                  <Button
                    onPress={() => router.push("/notifications")}
                    size="sm"
                    variant="light"
                    color="primary"
                    className="w-full"
                  >
                    View all notifications
                  </Button>
                </div>
              </>
            )}
          </CardBody>
        </Card>
      )}
    </div>
  );
}
