import mongoose from "mongoose";
import { size } from "zod";
import th from "zod/v4/locales/th.cjs";

const companySchema = new mongoose.Schema(
  {
    companyName: { type: String, required: true },
    uan: { type: String, required: true },
    address: { type: String, required: true },
    mobileNo: { type: String, required: true },
    email: { type: String, required: true },
    ntn: { type: String, required: true },
    taxId: { type: String, required: true },
    website: { type: String, required: true },
    regNo: { type: String, required: true },
    whatsapp: { type: String, required: true },
    color: { type: String, required: true },
    logo: [
      {
        name: { type: String },
        url: { type: String },
        type: { type: String },
        size: { type: Number },
        key: { type: String },
        thumbnail: { type: String },
      },
    ], // Array of URLs or paths to the images
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    deletedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    removed: {
      type: Boolean,
      default: false,
    },
    brandColor: {
      type: String,
      default: "#3b82f6", 
      validate: {
        validator: function (v) {
          return /^#[0-9A-F]{6}$/i.test(v);
        },
        message: (props) => `${props.value} is not a valid hex color!`,
      },
    },
  },
  { timestamps: true }
);

export default mongoose.models.Company ||
  mongoose.model("Company", companySchema);
