import mongoose from "mongoose";

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Event title is required"],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    start: {
      type: Date,
      required: [true, "Start date is required"],
    },
    end: {
      type: Date,
      required: [true, "End date is required"],
    },
    allDay: {
      type: Boolean,
      default: false,
    },
    location: {
      type: String,
      trim: true,
    },
    color: {
      type: String,
      default: "#3174ad",
    },
    attendees: [
      {
        name: String,
        email: String,
      },
    ],
    reminders: [
      {
        time: Date,
        type: {
          type: String,
          enum: ["email", "notification"],
          default: "notification",
        },
      },
    ],
    status: {
      type: String,
      enum: ["scheduled", "completed", "cancelled"],
      default: "scheduled",
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
  }
);

// Index for efficient querying by date range
eventSchema.index({ start: 1, end: 1 });

// Validation: End date must be after start date
eventSchema.pre("save", function (next) {
  if (this.end <= this.start) {
    next(new Error("End date must be after start date"));
  }
  next();
});

const Event = mongoose.models.Event || mongoose.model("Event", eventSchema);

export default Event;