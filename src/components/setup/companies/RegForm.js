"use client";

import React, { useEffect } from "react";
import { Input, Button, Textarea, form } from "@heroui/react";
import { useFormik } from "formik";
import { useSession } from "next-auth/react";
import { motion } from "framer-motion";
import {
  Building2,
  Phone,
  Mail,
  Globe,
  FileText,
  Hash,
  Landmark,
  MessageCircleMore,
  ShieldCheck,
  Clipboard,
  Save,
  X,
  AlertCircle,
  MapPin,
  Building,
  CreditCard,
  PhoneCall,
} from "lucide-react";
import FileUpload from "../../ui/FileUpload";
import { toast } from "sonner";

// Import CRUD hooks
import { useCompanies } from "@/hooks/useCrud";

const RegForm = ({ data, setCompany, onSuccess, onClose }) => {
  const { data: session } = useSession();
  const user = session?.user;

  // Use CRUD hooks instead of manual fetch
  const { useCreate, useUpdate } = useCompanies();
  const createMutation = useCreate();
  const updateMutation = useUpdate();

  // Get loading state from mutations
  const isLoading = createMutation.isPending || updateMutation.isPending;

  // Enhanced logging
  useEffect(() => {
    console.group("RegForm - Component Mount");
    console.log("Data received:", data);
    console.log("User session:", user);
    console.log("Is editing:", !!data?._id);
    console.groupEnd();
  }, [data, user]);

  const formik = useFormik({
    initialValues: {
      companyName: data?.companyName || "",
      uan: data?.uan || "",
      address: data?.address || "",
      mobileNo: data?.mobileNo || "",
      email: data?.email || "",
      ntn: data?.ntn || "",
      taxId: data?.taxId || "",
      website: data?.website || "",
      regNo: data?.regNo || "",
      whatsapp: data?.whatsapp || "",
      logo: data?.logo,
    },
    enableReinitialize: true,
    validate: (values) => {
      console.log("Form validation running for:", Object.keys(values));
      const errors = {};

      // Required field validation
      const requiredFields = ["companyName", "email", "mobileNo"];
      requiredFields.forEach((field) => {
        if (!values[field]?.trim()) {
          errors[field] = "This field is required";
        }
      });

      // Email validation
      if (
        values.email &&
        !/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(values.email)
      ) {
        errors.email = "Invalid email address";
      }

      // Website validation
      if (values.website && !/^https?:\/\/.+\..+/.test(values.website)) {
        errors.website = "Please enter a valid URL (e.g., https://example.com)";
      }

      console.log("❌ Validation errors:", errors);
      return errors;
    },
    onSubmit: async (values, { resetForm }) => {
      console.group(" Form Submission");
      console.log("Form values:", values);
      console.log("Is editing:", !!data?._id);

      try {
        let result;
        if (data?._id) {
          console.log("📝 Updating company with ID:", data._id);
          result = await updateMutation.mutateAsync({
            id: data._id,
            data: { ...values, updatedBy: user?.id },
          });
        } else {
          console.log("➕ Creating new company");
          result = await createMutation.mutateAsync({
            ...values,
            createdBy: user?.id,
          });
        }

        console.log("✅ CRUD Hook Response:", result);

        // Update company list (if needed for legacy compatibility)
        if (setCompany) {
          setCompany((prev) => {
            if (!Array.isArray(prev)) return [result];
            if (data?._id) {
              return prev.map((item) =>
                item._id === data._id ? result : item
              );
            } else {
              return [result, ...prev];
            }
          });
        }

        console.log("🎉 Form submission successful");

        // Call success callback
        if (onSuccess) {
          console.log("📞 Calling onSuccess callback");
          onSuccess();
        }

        // Reset form if creating new
        if (!data?._id) {
          resetForm();
        }
      } catch (err) {
        console.error("❌ Form submission error:", err);
        // Error handling is already done in the CRUD hooks with toast notifications
      } finally {
        console.groupEnd();
      }
    },
  });

  const inputVariants = {
    focus: { scale: 1.02, transition: { duration: 0.2 } },
    blur: { scale: 1, transition: { duration: 0.2 } },
  };

  return (
    <div className="bg-white">
      {/* Form Header */}
      <div className="bg-gradient-to-r from-gray-50 to-gray-100 p-6 border-b border-gray-200">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-100 rounded-lg">
            <Building2 className="h-5 w-5 text-blue-600" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900">
              Company Information
            </h3>
            <p className="text-sm text-gray-600">
              {data?._id
                ? "Update company details"
                : "Enter new company details"}
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={formik.handleSubmit} className="p-6 space-y-6">
        {/* File Upload Section */}
        <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
          <div className="flex items-center gap-2 mb-3">
            <FileText className="h-4 w-4 text-gray-600" />
            <span className="text-sm font-medium text-gray-700">
              Company Logo
            </span>
          </div>
          <FileUpload
            initialValues={formik.values.logo}
            updateFiles={(files) => {
              formik.setFieldValue("logo", files[0]);
            }}
          />
        </div>

        {/* Form Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Company Name */}
          <motion.div variants={inputVariants} className="md:col-span-2">
            <Input
              name="companyName"
              label="Company Name"
              placeholder="e.g. ABC Private Limited"
              value={formik.values.companyName}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              startContent={<Building className="h-4 w-4 text-gray-400" />}
              errorMessage={
                formik.touched.companyName && formik.errors.companyName
              }
              isInvalid={
                formik.touched.companyName && !!formik.errors.companyName
              }
              isRequired
              className="w-full"
              classNames={{
                input: "text-sm",
                label: "text-sm font-medium text-gray-700",
              }}
            />
          </motion.div>

          {/* UAN Number */}
          <motion.div variants={inputVariants}>
            <Input
              name="uan"
              label="UAN Number"
              placeholder="UAN-XXXX-XXXX"
              value={formik.values.uan}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              startContent={<ShieldCheck className="h-4 w-4 text-gray-400" />}
              errorMessage={formik.touched.uan && formik.errors.uan}
              isInvalid={formik.touched.uan && !!formik.errors.uan}
              className="w-full"
              classNames={{
                input: "text-sm",
                label: "text-sm font-medium text-gray-700",
              }}
            />
          </motion.div>

          {/* Registration Number */}
          <motion.div variants={inputVariants}>
            <Input
              name="regNo"
              label="Registration Number"
              placeholder="REG-XXXXX"
              value={formik.values.regNo}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              startContent={<Clipboard className="h-4 w-4 text-gray-400" />}
              errorMessage={formik.touched.regNo && formik.errors.regNo}
              isInvalid={formik.touched.regNo && !!formik.errors.regNo}
              className="w-full"
              classNames={{
                input: "text-sm",
                label: "text-sm font-medium text-gray-700",
              }}
            />
          </motion.div>

          {/* Email */}
          <motion.div variants={inputVariants}>
            <Input
              type="email"
              name="email"
              label="Company Email"
              placeholder="info@company.com"
              value={formik.values.email}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              startContent={<Mail className="h-4 w-4 text-gray-400" />}
              errorMessage={formik.touched.email && formik.errors.email}
              isInvalid={formik.touched.email && !!formik.errors.email}
              isRequired
              className="w-full"
              classNames={{
                input: "text-sm",
                label: "text-sm font-medium text-gray-700",
              }}
            />
          </motion.div>

          {/* Mobile Number */}
          <motion.div variants={inputVariants}>
            <Input
              name="mobileNo"
              label="Mobile Number"
              placeholder="+92 300 1234567"
              value={formik.values.mobileNo}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              startContent={<Phone className="h-4 w-4 text-gray-400" />}
              errorMessage={formik.touched.mobileNo && formik.errors.mobileNo}
              isInvalid={formik.touched.mobileNo && !!formik.errors.mobileNo}
              isRequired
              className="w-full"
              classNames={{
                input: "text-sm",
                label: "text-sm font-medium text-gray-700",
              }}
            />
          </motion.div>

          {/* WhatsApp Number */}
          <motion.div variants={inputVariants}>
            <Input
              name="whatsapp"
              label="WhatsApp Number"
              placeholder="+92 300 1234567"
              value={formik.values.whatsapp}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              startContent={
                <MessageCircleMore className="h-4 w-4 text-gray-400" />
              }
              errorMessage={formik.touched.whatsapp && formik.errors.whatsapp}
              isInvalid={formik.touched.whatsapp && !!formik.errors.whatsapp}
              className="w-full"
              classNames={{
                input: "text-sm",
                label: "text-sm font-medium text-gray-700",
              }}
            />
          </motion.div>

          {/* Website */}
          <motion.div variants={inputVariants}>
            <Input
              name="website"
              label="Website"
              placeholder="https://www.company.com"
              value={formik.values.website}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              startContent={<Globe className="h-4 w-4 text-gray-400" />}
              errorMessage={formik.touched.website && formik.errors.website}
              isInvalid={formik.touched.website && !!formik.errors.website}
              className="w-full"
              classNames={{
                input: "text-sm",
                label: "text-sm font-medium text-gray-700",
              }}
            />
          </motion.div>

          {/* NTN */}
          <motion.div variants={inputVariants}>
            <Input
              name="ntn"
              label="NTN Number"
              placeholder="1234567-8"
              value={formik.values.ntn}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              startContent={<Hash className="h-4 w-4 text-gray-400" />}
              errorMessage={formik.touched.ntn && formik.errors.ntn}
              isInvalid={formik.touched.ntn && !!formik.errors.ntn}
              className="w-full"
              classNames={{
                input: "text-sm",
                label: "text-sm font-medium text-gray-700",
              }}
            />
          </motion.div>

          {/* Tax ID */}
          <motion.div variants={inputVariants}>
            <Input
              name="taxId"
              label="Tax ID"
              placeholder="TAX-XXXXX"
              value={formik.values.taxId}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              startContent={<CreditCard className="h-4 w-4 text-gray-400" />}
              errorMessage={formik.touched.taxId && formik.errors.taxId}
              isInvalid={formik.touched.taxId && !!formik.errors.taxId}
              className="w-full"
              classNames={{
                input: "text-sm",
                label: "text-sm font-medium text-gray-700",
              }}
            />
          </motion.div>
          <motion.div
            variants={inputVariants}
            className="flex items-center gap-2"
          >
            <ShieldCheck className="h-5 w-5 text-gray-400" />
            <label
              htmlFor="brandColor"
              className="text-sm font-medium text-gray-700"
            >
              Brand Color
            </label>
            <input
              id="brandColor"
              name="brandColor"
              type="color"
              value={formik.values.brandColor || "#2563eb"}
              onChange={(e) =>
                formik.setFieldValue("brandColor", e.target.value)
              }
              onBlur={formik.handleBlur}
              className="w-10 h-10 cursor-pointer rounded border border-gray-300"
              // Optional: hide default browser styles
              style={{
                WebkitAppearance: "none",
                border: "none",
                background: "transparent",
              }}
            />
            {/* Optional: show hex value next to it */}
            <span className="text-sm text-gray-600">
              {formik.values.brandColor || "#2563eb"}
            </span>
          </motion.div>

          {/* Address */}
          <motion.div variants={inputVariants} className="md:col-span-2">
            <Textarea
              name="address"
              label="Company Address"
              placeholder="Enter complete address with city and postal code"
              value={formik.values.address}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              errorMessage={formik.touched.address && formik.errors.address}
              isInvalid={formik.touched.address && !!formik.errors.address}
              minRows={3}
              className="w-full"
              classNames={{
                input: "text-sm",
                label: "text-sm font-medium text-gray-700",
              }}
            />
          </motion.div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 pt-6 border-t border-gray-200">
          <Button
            type="submit"
            color="primary"
            className="flex-1 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800"
            isLoading={isLoading}
            startContent={!isLoading && <Save className="h-4 w-4" />}
            size="lg"
          >
            {data?._id ? "Update Company" : "Create Company"}
          </Button>

          {onClose && (
            <Button
              type="button"
              variant="bordered"
              className="px-6"
              onPress={() => {
                console.log("❌ Cancel button clicked");
                onClose();
              }}
              startContent={<X className="h-4 w-4" />}
              size="lg"
            >
              Cancel
            </Button>
          )}
        </div>
      </form>
    </div>
  );
};

export default RegForm;
