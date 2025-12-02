import mongoose from "mongoose";

const teamSchema = new mongoose.Schema(
  {
    teamName: {
      type: String,
      required: [true, "Team name is required"],
      trim: true,
    },

    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      required: [true, "Company is required"],
    },

    departmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Department",
      required: [true, "Department is required"],
    },

    leads: [
      {
        userId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: [true, "Lead userId is required"],
        },
        notifications: [
          {
            type: String,
            enum: ["email", "sms", "push"],
            default: [],
          },
        ],
      },
    ],

    members: [
      {
        userId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: [true, "Member userId is required"],
        },
        notifications: [
          {
            type: String,
            enum: ["email", "sms", "push"],
            default: [],
          },
        ],
      },
    ],
  },
  { timestamps: true }
);

// Prevent model overwrite upon hot reloads in Next.js
export default mongoose.models.Team || mongoose.model("Team", teamSchema);
