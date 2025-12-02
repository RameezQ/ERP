// components/profile/EditPersonalInfo.jsx
"use client";

import React, { useEffect, useState } from "react";
import {
  Input,
  RadioGroup,
  Radio,
  Select,
  SelectItem,
  DatePicker,
} from "@heroui/react";
import {
  CalendarDate,
  parseDate,
  getLocalTimeZone,
} from "@internationalized/date";
import {
  MailIcon,
  UserIcon,
  HomeIcon,
  PhoneIcon,
  CalendarIcon,
  FingerprintIcon,
  ShieldCheckIcon,
  HeartPulse,
  GraduationCap,
  MapPinIcon,
  CameraIcon,
  BanknoteArrowUp,
} from "lucide-react";
import { useFormik } from "formik";
import * as Yup from "yup";
import { motion } from "framer-motion";
import PrimaryButton from "@/components/ui/PrimaryButton";
import SecButton from "@/components/ui/SecButton";
import { bloodGroups } from "@/constants";
import { useSkills } from "@/hooks/useCrud";
import InputField from "@/components/reports/InputFiled";
import { getInitials } from "@/lib/utils";
import { FileUpload } from "../ui";
import SignatureUpload from "../hr/employees/SignatureUpload";
import { BuildingOfficeIcon } from "@heroicons/react/24/outline";

const EditPersonalInfo = ({ user, onSave, onCancel, isLoading = false }) => {
  const [previewImage, setPreviewImage] = useState(user.avatar?.url || null);
  const [sigMode, setSigMode] = useState("draw");
  useEffect(() => {
    setPreviewImage(user.avatar?.url);
  }, [user?.avatar]);

  const { useGetAll: useGetSkills } = useSkills();
  const { data: skillsData } = useGetSkills();
  const availableSkills = skillsData?.skills || [];

  const formik = useFormik({
    initialValues: {
      firstName: user?.name || user.firstName || "",
      fatherName: user?.fatherName || "",
      email: user?.email || "",
      phone: user?.phone || "",
      cnic: user?.cnic || "",
      dob: (() => {
        if (!user?.dob) return "";
        try {
          // Check if it's a valid date string
          const date = new Date(user.dob);
          if (isNaN(date.getTime())) return "";
          // Check if year is reasonable (not in far future/past)
          const year = date.getFullYear();
          if (year < 1900 || year > 2100) return "";
          return user.dob.slice(0, 10);
        } catch {
          return "";
        }
      })(),
      religion: user?.religion || "",
      maritalStatus: user?.maritalStatus || "",
      bloodGroup: user?.bloodGroup || "",
      skills: user?.skills || [],
      avatar: Array.isArray(user?.avatar) ? user.avatar : [],
      signature: user?.signature || null,
      // Address fields
      street: user?.permanentAddress?.street || "",
      city: user?.permanentAddress?.city || "",
      state: user?.permanentAddress?.state || "",
      postalCode: user?.permanentAddress?.postalCode || "",

      // Emergency contact
      emergencyName: user?.emergencyContact?.name || "",
      emergencyPhone: user?.emergencyContact?.phone || "",
      emergencyRelation: user?.emergencyContact?.relation || "",
      // Bank Details 
      bankAccountHolderName: user?.bankDetails?.accountHolderName || "",
      bankAccountNumber: user?.bankDetails?.accountNumber || "",
      bankName: user?.bankDetails?.bankName || "",
    },
    validationSchema: Yup.object({
      firstName: Yup.string().required("Name is required"),
      email: Yup.string()
        .email("Invalid email format")
        .required("Email is required"),
      phone: Yup.string().required("Phone number is required"),
      cnic: Yup.string().required("CNIC is required"),
      dob: Yup.string()
        .required("Date of birth is required")
        .test("valid-date", "Please enter a valid date", (value) => {
          if (!value) return false;
          try {
            const date = new Date(value);
            if (isNaN(date.getTime())) return false;
            const year = date.getFullYear();
            return year >= 1900 && year <= 2100;
          } catch {
            return false;
          }
        }),
      maritalStatus: Yup.string().required("Marital status is required"),
      bloodGroup: Yup.string().required("Blood group is required"),
      emergencyName: Yup.string().required(
        "Emergency contact name is required"
      ),
      emergencyPhone: Yup.string().required(
        "Emergency contact phone is required"
      ),
      bankAccountHolderName: Yup.string().required(
        "Bank account holder name is required"
      ),
      bankAccountNumber: Yup.string().required(
        "Bank account number is required"
      ),
      bankName: Yup.string().required("Bank name is required"),
    }),
    onSubmit: async (values) => {
      const formattedData = {
        name: values.firstName,
        email: values.email,
        phone: values.phone,
        fatherName: values.fatherName,
        cnic: values.cnic,
        dob: values.dob,
        religion: values.religion,
        maritalStatus: values.maritalStatus,
        bloodGroup: values.bloodGroup,
        skills: values.skills,
        avatar: values.avatar,
        signature: values.signature,
        permanentAddress: {
          street: values.street,
          city: values.city,
          state: values.state,
          postalCode: values.postalCode,
        },
        emergencyContact: {
          name: values.emergencyName,
          phone: values.emergencyPhone,
          relation: values.emergencyRelation,
        },
        bankDetails: {
          accountHolderName: values.bankAccountHolderName,
          accountNumber: values.bankAccountNumber,
          bankName: values.bankName,
        },
      };

      await onSave(formattedData);
    },
  });

  const getAvatarUrl = (avatarArray) => {
    if (!Array.isArray(avatarArray) || avatarArray.length === 0) return null;
    return avatarArray[0].url || null;
  };

  const currentAvatarUrl = previewImage || getAvatarUrl(formik.values.avatar);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
      <form onSubmit={formik.handleSubmit} className="space-y-8">
        {/* Avatar Section */}
        <div className="relative bg-gradient-to-r from-blue-500 to-indigo-600 h-32">
          <div className="absolute -bottom-16 left-8">
            <div className="relative">
              {currentAvatarUrl ? (
                <img
                  src={currentAvatarUrl}
                  alt={formik.values.firstName || "User Avatar"}
                  className="h-32 w-32 rounded-full ring-4 ring-white object-cover"
                />
              ) : (
                <div className="h-32 w-32 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white text-4xl font-bold ring-4 ring-white">
                  {getInitials(formik.values.firstName || "User")}
                </div>
              )}

              {/* Avatar Upload Button Overlay */}
              <div className="absolute inset-0 flex items-center justify-center rounded-full">
                <FileUpload
                  accept="png,jpg,jpeg"
                  label="Upload your profile picture"
                  maxFiles={1}
                  designType="round"
                  showList={true}
                  folderName="avatar"
                  initialValues={[user.avatar]}
                  title="Upload"
                  updateFiles={(files, action) => {
                    const file = files?.[0] || null;
                    formik.setFieldValue("avatar", file);
                    setPreviewImage(file?.url || null);
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="p-6 pt-12 space-y-6">
          {/* Personal Information Section */}
          <div className="">
            <h2 className="text-xl font-bold text-gray-800 mb-4">
              Personal Information
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <InputField
                required
                label="Full Name"
                name="firstName"
                labelPlacement="outside"
                placeholder="Enter your full name"
                value={formik.values.firstName}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                startContent={<UserIcon className="h-5 w-5 text-gray-400" />}
                isInvalid={
                  formik.touched.firstName && !!formik.errors.firstName
                }
                errorMessage={
                  formik.touched.firstName && formik.errors.firstName
                }
              />

              <InputField
                label="Father's Name"
                name="fatherName"
                labelPlacement="outside"
                placeholder="Enter father's name"
                value={formik.values.fatherName}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                startContent={<UserIcon className="h-5 w-5 text-gray-400" />}
              />

              <InputField
                required
                label="Email Address"
                type="email"
                name="email"
                labelPlacement="outside"
                placeholder="you@example.com"
                value={formik.values.email}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                startContent={<MailIcon className="h-5 w-5 text-gray-400" />}
                isInvalid={formik.touched.email && !!formik.errors.email}
                errorMessage={formik.touched.email && formik.errors.email}
              />

              <InputField
                required
                label="Phone Number"
                name="phone"
                labelPlacement="outside"
                placeholder="+92 300 1234567"
                value={formik.values.phone}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                startContent={<PhoneIcon className="h-5 w-5 text-gray-400" />}
                isInvalid={formik.touched.phone && !!formik.errors.phone}
                errorMessage={formik.touched.phone && formik.errors.phone}
              />

              <InputField
                required
                label="CNIC"
                name="cnic"
                labelPlacement="outside"
                placeholder="XXXXX-XXXXXXX-X"
                value={formik.values.cnic}
                onChange={(e) => {
                  let value = e.target.value.replace(/\D/g, "");

                  if (value.length > 5 && value.length <= 12)
                    value = value.slice(0, 5) + "-" + value.slice(5);
                  else if (value.length > 12)
                    value =
                      value.slice(0, 5) +
                      "-" +
                      value.slice(5, 12) +
                      "-" +
                      value.slice(12, 13);

                  formik.setFieldValue("cnic", value);
                }}
                onBlur={formik.handleBlur}
                startContent={
                  <FingerprintIcon className="h-5 w-5 text-gray-400" />
                }
                isInvalid={formik.touched.cnic && !!formik.errors.cnic}
                errorMessage={formik.touched.cnic && formik.errors.cnic}
              />

              <DatePicker
                label="Date of Birth"
                name="dob"
                labelPlacement="outside"
                value={(() => {
                  if (!formik.values.dob) return null;
                  try {
                    return parseDate(formik.values.dob);
                  } catch {
                    return null;
                  }
                })()}
                onChange={(date) => {
                  formik.setFieldValue("dob", date ? date.toString() : "");
                }}
                onBlur={formik.handleBlur}
                isRequired
                showMonthAndYearPickers
                className="max-w-sm"
                isInvalid={formik.touched.dob && !!formik.errors.dob}
                errorMessage={formik.touched.dob && formik.errors.dob}
              />

              <InputField
                label="Religion"
                name="religion"
                labelPlacement="outside"
                placeholder="Enter religion"
                value={formik.values.religion}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                startContent={
                  <ShieldCheckIcon className="h-5 w-5 text-gray-400" />
                }
              />

              <Select
                label="Skills"
                labelPlacement="outside"
                selectionMode="multiple"
                selectedKeys={new Set(formik.values.skills || [])}
                onSelectionChange={(keys) => {
                  const arr =
                    keys === "all"
                      ? availableSkills.map((s) => s.title)
                      : Array.from(keys ?? []);
                  formik.setFieldValue("skills", arr);
                }}
                startContent={
                  <GraduationCap className="h-5 w-5 text-gray-400" />
                }
                placeholder="Select skills"
                classNames={{
                  label: "!text-gray-600",
                  trigger:
                    "h-[40px] rounded-lg border border-gray-300 bg-white",
                  value: "text-sm font-medium text-gray-700",
                }}
                className="w-full">
                {availableSkills.map((s) => (
                  <SelectItem key={s.title} value={s.title}>
                    {s.title}
                  </SelectItem>
                ))}
              </Select>
            </div>

            {/* Marital Status & Blood Group Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Marital Status <span className="text-red-500">*</span>
                </label>
                <RadioGroup
                  orientation="horizontal"
                  value={formik.values.maritalStatus}
                  onValueChange={(val) =>
                    formik.setFieldValue("maritalStatus", val)
                  }>
                  <Radio value="Single">Single</Radio>
                  <Radio value="Married">Married</Radio>
                  <Radio value="Divorced">Divorced</Radio>
                </RadioGroup>
                {formik.touched.maritalStatus &&
                  formik.errors.maritalStatus && (
                    <p className="text-red-500 text-sm mt-1">
                      {formik.errors.maritalStatus}
                    </p>
                  )}
              </div>

              <Select
                label="Blood Group"
                labelPlacement="outside"
                selectedKeys={[formik.values.bloodGroup]}
                onChange={(e) =>
                  formik.setFieldValue("bloodGroup", e?.target?.value ?? "")
                }
                startContent={<HeartPulse className="h-5 w-5 text-gray-400" />}
                isInvalid={
                  formik.touched.bloodGroup && !!formik.errors.bloodGroup
                }
                errorMessage={
                  formik.touched.bloodGroup && formik.errors.bloodGroup
                }
                classNames={{
                  label: "!text-gray-600",
                  trigger:
                    "h-[40px] rounded-lg border border-gray-300 bg-white",
                  value: "text-sm font-medium text-gray-700",
                }}>
                {bloodGroups.map((group) => (
                  <SelectItem key={group.value} value={group.value}>
                    {group.label}
                  </SelectItem>
                ))}
              </Select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-2">
                Signature
              </label>
              <div className="flex gap-2 mb-3">
                <button
                  type="button"
                  onClick={() => setSigMode("draw")}
                  className={`px-3 py-1 rounded border ${
                    sigMode === "draw"
                      ? "bg-primary text-primary-foreground"
                      : "bg-default-50 hover:bg-default-100"
                  }`}>
                  Draw on Canvas
                </button>
                <button
                  type="button"
                  onClick={() => setSigMode("upload")}
                  className={`px-3 py-1 rounded border ${
                    sigMode === "upload"
                      ? "bg-primary text-primary-foreground"
                      : "bg-default-50 hover:bg-default-100"
                  }`}>
                  Upload Image
                </button>
              </div>
              {sigMode === "draw" ? (
                <SignatureUpload
                  value={formik.values.signature}
                  onChange={(sigUrl) =>
                    formik.setFieldValue("signature", sigUrl || "")
                  }
                />
              ) : (
                <FileUpload
                  accept="image/*"
                  label="Upload Signature Image"
                  folderName="signatures"
                  maxFiles={1}
                  showList={true}
                  initialValues={
                    formik.values.signature
                      ? [{ url: formik.values.signature || "" }]
                      : []
                  }
                  updateFiles={(files, action) =>
                    formik.setFieldValue("signature", files[0]?.url || "")
                  }
                />
              )}
            </div>
          </div>
          {/* Address Section */}
          <div>
            <h2 className="text-xl font-bold text-gray-800 mb-4">
              Address Information
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <InputField
                label="Street Address"
                name="street"
                labelPlacement="outside"
                placeholder="e.g. 123 Main Street"
                value={formik.values.street}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                startContent={<MapPinIcon className="h-5 w-5 text-gray-400" />}
              />

              <InputField
                label="City"
                name="city"
                labelPlacement="outside"
                placeholder="e.g. Lahore"
                value={formik.values.city}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                startContent={<HomeIcon className="h-5 w-5 text-gray-400" />}
              />

              <InputField
                label="State/Province"
                name="state"
                labelPlacement="outside"
                placeholder="e.g. Punjab"
                value={formik.values.state}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                startContent={<MapPinIcon className="h-5 w-5 text-gray-400" />}
              />

              <InputField
                label="Postal Code"
                name="postalCode"
                labelPlacement="outside"
                placeholder="e.g. 54000"
                value={formik.values.postalCode}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                startContent={<MapPinIcon className="h-5 w-5 text-gray-400" />}
              />
            </div>
          </div>
          {/* Emergency Contact Section */}
          <div>
            <h2 className="text-xl font-bold text-gray-800 mb-4">
              Emergency Contact
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <InputField
                required
                label="Contact Name"
                name="emergencyName"
                labelPlacement="outside"
                placeholder="Emergency contact name"
                value={formik.values.emergencyName}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                startContent={<UserIcon className="h-5 w-5 text-gray-400" />}
                isInvalid={
                  formik.touched.emergencyName && !!formik.errors.emergencyName
                }
                errorMessage={
                  formik.touched.emergencyName && formik.errors.emergencyName
                }
              />

              <InputField
                required
                label="Contact Phone"
                name="emergencyPhone"
                labelPlacement="outside"
                placeholder="+92 300 1234567"
                value={formik.values.emergencyPhone}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                startContent={<PhoneIcon className="h-5 w-5 text-gray-400" />}
                isInvalid={
                  formik.touched.emergencyPhone &&
                  !!formik.errors.emergencyPhone
                }
                errorMessage={
                  formik.touched.emergencyPhone && formik.errors.emergencyPhone
                }
              />

              <InputField
                label="Relation"
                name="emergencyRelation"
                labelPlacement="outside"
                placeholder="e.g. Father, Mother, Spouse"
                value={formik.values.emergencyRelation}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                startContent={<UserIcon className="h-5 w-5 text-gray-400" />}
              />
            </div>
          </div>
          {/* Bank Details Section */}
          <div>
            <h2 className="text-xl font-bold text-gray-800 mb-4">
              Bank Details
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <InputField
                required
                label="Account Holder Name"
                name="bankAccountHolderName"
                labelPlacement="outside"
                placeholder="Account Holder Name..."
                value={formik.values.bankAccountHolderName}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                startContent={<UserIcon className="h-5 w-5 text-gray-400" />}
                isInvalid={
                  formik.touched.bankAccountHolderName &&
                  !!formik.errors.bankAccountHolderName
                }
                errorMessage={
                  formik.touched.emergencyName && formik.errors.emergencyName
                }
              />

              <InputField
                required
                label="Account Number"
                name="bankAccountNumber"
                labelPlacement="outside"
                placeholder="Account Number..."
                value={formik.values.bankAccountNumber}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                startContent={
                  <BuildingOfficeIcon className="h-5 w-5 text-gray-400" />
                }
                isInvalid={
                  formik.touched.emergencyPhone &&
                  !!formik.errors.emergencyPhone
                }
                errorMessage={
                  formik.touched.emergencyPhone && formik.errors.emergencyPhone
                }
              />

              <InputField
                label=" Bank Name"
                name="bankName"
                labelPlacement="outside"
                placeholder="Bank Name..."
                value={formik.values.bankName}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                startContent={
                  <BanknoteArrowUp className="h-5 w-5 text-gray-400" />
                }
              />
            </div>
          </div>
          {/* Action Buttons */}
          <div className="flex justify-end space-x-4 pt-6 border-t border-gray-200">
            <SecButton type="button" onClick={onCancel} disabled={isLoading}>
              Cancel
            </SecButton>
            <PrimaryButton type="submit" disabled={isLoading}>
              {isLoading ? "Saving..." : "Save Changes"}
            </PrimaryButton>
          </div>
        </div>
      </form>
    </motion.div>
  );
};

export default EditPersonalInfo;
