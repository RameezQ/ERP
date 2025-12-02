import mongoose from "mongoose";

const GeneralSettingSchema = new mongoose.Schema(
  {
    // company: removed for global settings
    currency: { type: String, default: "USD" },
    taxYearStart: { type: Date },
    taxYearEnd: { type: Date },
    payrollCycle: {
      type: String,
      enum: ["Monthly", "Bi-Monthly", "Weekly", "Custom"],
      default: "Monthly",
    },
    payrollMonthStart: { type: Number, min: 1, max: 31, default: 1 },
    payrollMonthEnd: { type: Number, min: 1, max: 31, default: 31 },

    // Provident Fund Settings
    providentFundPercentage: { type: Number, default: 5, min: 0, max: 50 },
    loanPolicy: {
      enabled: { type: Boolean, default: true },
      maxLines: { type: Number, default: 3, min: 1, max: 10 },
      nextLoanWaitingDays: { type: Number, default: 30, min: 0 },
      applicationStartDay: { type: Number, min: 1, max: 31, default: 1 },
      applicationEndDay: { type: Number, min: 1, max: 31, default: 31 },
      returnTypes: {
        type: [String],
        enum: ["installment", "lumpsum"],
        default: ["installment", "lumpsum"],
      },
      defaultReturnType: {
        type: String,
        enum: ["installment", "lumpsum"],
        default: "installment",
      },
      maxAmountPercentage: { type: Number, default: 100, min: 1, max: 100 },
      confirmationStatements: {
        type: [
          {
            text: { type: String, required: true },
            required: { type: Boolean, default: true },
            order: { type: Number, default: 0 },
          },
        ],
        default: [
          {
            text: "I confirm that my requested loan does not exceed one month's gross salary.",
            required: true,
            order: 1,
          },
        ],
      },
    },

    // Advance Policy Settings
    advancePolicy: {
      enabled: { type: Boolean, default: true },
      maxLines: { type: Number, default: 2, min: 1, max: 10 },
      nextAdvanceWaitingDays: { type: Number, default: 30, min: 0 },
      applicationStartDay: { type: Number, min: 1, max: 31, default: 1 },
      applicationEndDay: { type: Number, min: 1, max: 31, default: 31 },
      returnTypes: {
        type: [String],
        enum: ["installment", "lumpsum"],
        default: ["installment", "lumpsum"],
      },
      defaultReturnType: {
        type: String,
        enum: ["installment", "lumpsum"],
        default: "lumpsum",
      },
      maxAmountPercentage: { type: Number, default: 50, min: 1, max: 100 },
      confirmationStatements: {
        type: [
          {
            text: { type: String, required: true },
            required: { type: Boolean, default: true },
            order: { type: Number, default: 0 },
          },
        ],
        default: [
          {
            text: "I confirm that my requested advance does not exceed 50% of my gross salary.",
            required: true,
            order: 1,
          },
        ],
      },
    },
  },
  { timestamps: true }
);

// Prevent model overwrite upon hot-reload
export default mongoose.models.GeneralSetting ||
  mongoose.model("GeneralSetting", GeneralSettingSchema);
