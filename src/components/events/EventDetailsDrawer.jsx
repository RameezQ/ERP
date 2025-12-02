// components/events/EventDetailsDrawer.jsx
"use client";

import React, { useEffect } from "react";
import { X, Trash2, Calendar, MapPin, Clock } from "lucide-react";
import toast from "react-hot-toast";
import Button from "../ui/Button";

const EventDetailsDrawer = ({ isOpen, onClose, event, onEventDeleted }) => {
  // Close on Escape key
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
      document.body.style.overflow = "hidden";
    }

    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "unset";
    };
  }, [isOpen, onClose]);

  const handleDelete = async () => {
    if (!event?._id) {
      console.error("No event ID found");
      toast.error("Cannot delete: No event ID");
      return;
    }

    const confirmDelete = window.confirm(
      "Are you sure you want to delete this event?"
    );
    if (!confirmDelete) return;

    console.log("Deleting event:", event._id);

    try {
      const res = await fetch(`/api/events?id=${event._id}`, {
        method: "DELETE",
      });

      const data = await res.json();
      console.log("Delete response:", data);

      if (data.success) {
        toast.success("Event deleted successfully!");
        onEventDeleted();
        onClose();
      } else {
        toast.error(data.message || "Failed to delete event");
      }
    } catch (error) {
      console.error("Delete error:", error);
      toast.error("Failed to delete event");
    }
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 z-50 transition-opacity duration-300"
        onClick={onClose}
      />

      {/* Drawer */}
      <div className="fixed right-0 top-0 bottom-0 w-full max-w-md bg-white shadow-2xl z-50 transform transition-transform duration-300 ease-out overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">
              Event Details
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X size={20} className="text-gray-600 cursor-pointer" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {event ? (
            <>
              {/* Title */}
              <div>
                <h3 className="text-2xl font-bold text-gray-900 mb-2">
                  {event.title}
                </h3>
              </div>

              {/* Date & Time */}
              <div className="flex items-start gap-3 p-4 bg-blue-50 rounded-lg">
                <Calendar
                  className="text-blue-600 mt-1 flex-shrink-0"
                  size={20}
                />
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-700 mb-1">
                    Date & Time
                  </p>
                  <p className="text-sm text-gray-600">
                    <span className="font-medium">Start:</span>{" "}
                    {new Date(event.start).toLocaleString("en-US", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </p>
                  <p className="text-sm text-gray-600">
                    <span className="font-medium">End:</span>{" "}
                    {new Date(event.end).toLocaleString("en-US", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </p>
                </div>
              </div>

              {/* All Day */}
              <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
                <Clock className="text-gray-600 flex-shrink-0" size={20} />
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-700">
                    All Day Event
                  </p>
                  <p className="text-sm text-gray-600">
                    {event.allDay ? "Yes" : "No"}
                  </p>
                </div>
              </div>

              {/* Description */}
              {event.description && (
                <div className="p-4 bg-gray-50 rounded-lg">
                  <h4 className="text-sm font-medium text-gray-700 mb-2">
                    Description
                  </h4>
                  <p className="text-sm text-gray-600 whitespace-pre-wrap">
                    {event.description}
                  </p>
                </div>
              )}

              {/* Location */}
              {event.location && (
                <div className="flex items-start gap-3 p-4 bg-green-50 rounded-lg">
                  <MapPin
                    className="text-green-600 mt-1 flex-shrink-0"
                    size={20}
                  />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-700 mb-1">
                      Location
                    </p>
                    <p className="text-sm text-gray-600">{event.location}</p>
                  </div>
                </div>
              )}

              {/* Event ID (for debugging) */}
              <div className="p-3 bg-gray-100 rounded text-xs text-gray-500 font-mono">
                ID: {event._id || event.id}
              </div>
            </>
          ) : (
            <div className="text-center py-8 text-gray-500">
              No event selected
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="sticky bottom-0 bg-white border-t border-gray-200 p-6 space-y-3  gap-2">
          <button
            onClick={handleDelete}
            className="w-full flex items-center cursor-pointer justify-center gap-2 px-4 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium"
          >
            <Trash2 size={18} />
            Delete Event
          </button>
          <button
            onClick={onClose}
            className="w-full px-4 py-3 border-2 cursor-pointer border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors font-medium"
          >
            Close
          </button>
        </div>
      </div>
    </>
  );
};

export default EventDetailsDrawer;
