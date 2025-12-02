// models/Notification.js
import mongoose from "mongoose";

const NotificationSchema = new mongoose.Schema(
  {
    // Optional link to Task or other entities
    task: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Task",
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User", // user who sent the notification
      required: true,
    },
    receiver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User", // user who will receive the notification
      required: true,
    },
    title: {
      type: String,
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      enum: ["info", "success", "warning", "error"],
      default: "info",
    },
    // Delivery method for this notification
    method: {
      type: String,
      enum: ["in_app", "email", "sms"],
      default: "in_app",
    },
    methods: [
      {
        type: String,
        enum: ["in_app", "email", "sms"],
        default: "in_app",
      },
    ],
    isRead: {
      type: Boolean,
      default: false,
    },
    link: {
      type: String,
    },
  },
  { timestamps: true }
);

export default mongoose.models.Notification ||
  mongoose.model("Notification", NotificationSchema);
