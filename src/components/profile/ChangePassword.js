// components/profile/ChangePassword.jsx
"use client";

import { useState } from "react";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerBody,
  DrawerFooter,
  Button,
  Input,
  Card,
  CardBody,
  Divider,
} from "@heroui/react";
import {
  EyeIcon,
  EyeSlashIcon,
  LockClosedIcon,
  ShieldCheckIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { toast } from "sonner";

export default function ChangePassword({ isOpen, onClose }) {
  const [formData, setFormData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmNewPassword: "",
  });
  const [errors, setErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [showPasswords, setShowPasswords] = useState({
    currentPassword: false,
    newPassword: false,
    confirmNewPassword: false,
  });

  const validateField = (name, value) => {
    if (name === "currentPassword" && !value)
      return "Current password is required";
    if (name === "newPassword") {
      if (!value) return "New password is required";
      if (value.length < 8) return "Password must be at least 8 characters";
      if (!/(?=.*[a-z])/.test(value))
        return "Password must contain at least one lowercase letter";
      if (!/(?=.*[A-Z])/.test(value))
        return "Password must contain at least one uppercase letter";
      if (!/(?=.*\d)/.test(value))
        return "Password must contain at least one number";
    }
    if (name === "confirmNewPassword") {
      if (!value) return "Please confirm your new password";
      if (value !== formData.newPassword) return "Passwords do not match";
    }
    return "";
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const togglePasswordVisibility = (field) => {
    setShowPasswords((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  const validateForm = () => {
    const newErrors = {};
    Object.keys(formData).forEach((field) => {
      const error = validateField(field, formData[field]);
      if (error) newErrors[field] = error;
    });
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    setIsSaving(true);
    try {
      const response = await fetch("/api/user/change-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        toast.success("Password changed successfully!");
        setFormData({
          currentPassword: "",
          newPassword: "",
          confirmNewPassword: "",
        });
        setErrors({});
        onClose();
      } else {
        toast.error(data.error || "Failed to change password");
        if (data.error) {
          // Set error for current password field if it's incorrect
          if (data.error.includes("Current password is incorrect")) {
            setErrors({ currentPassword: "Current password is incorrect" });
          }
        }
      }
    } catch (error) {
      console.error("Password change error:", error);
      toast.error("An unexpected error occurred");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Drawer isOpen={isOpen} onOpenChange={onClose} size="3xl" placement="right">
      <DrawerContent className="">
        {(close) => (
          <>
            <DrawerHeader className="flex items-center justify-between p-6 border-b">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary-100 rounded-lg">
                  <LockClosedIcon className="w-6 h-6 text-primary-600" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">
                    Change Password
                  </h2>
                  <p className="text-sm text-gray-500">
                    Update your account password
                  </p>
                </div>
              </div>
            </DrawerHeader>
            <DrawerBody className="p-6 space-y-6">
              {/* Security Info Card */}
              <Card className="bg-blue-50 border-blue-200">
                <CardBody className="p-4">
                  <div className="flex items-start gap-3">
                    <ShieldCheckIcon className="w-5 h-5 text-blue-600 mt-0.5" />
                    <div>
                      <h4 className="font-medium text-blue-900 mb-1">
                        Security Requirements
                      </h4>
                      <ul className="text-sm text-blue-700 space-y-1">
                        <li>• At least 8 characters long</li>
                        <li>• Contains uppercase and lowercase letters</li>
                        <li>• Contains at least one number</li>
                        <li>• Different from your current password</li>
                      </ul>
                    </div>
                  </div>
                </CardBody>
              </Card>

              <div className="space-y-7 gap-2">
                <Input
                  name="currentPassword"
                  type={showPasswords.currentPassword ? "text" : "password"}
                  label="Current Password"
                  placeholder="Enter your current password"
                  value={formData.currentPassword}
                  labelPlacement="outside"
                  onChange={handleInputChange}
                  isInvalid={!!errors.currentPassword}
                  errorMessage={errors.currentPassword}
                  size="lg"
                  classNames={{
                    input: "text-base",
                    inputWrapper: "h-12",
                  }}
                  endContent={
                    <Button
                      isIconOnly
                      variant="light"
                      size="sm"
                      onPress={() =>
                        togglePasswordVisibility("currentPassword")
                      }
                    >
                      {showPasswords.currentPassword ? (
                        <EyeSlashIcon className="h-5 w-5 text-gray-500" />
                      ) : (
                        <EyeIcon className="h-5 w-5 text-gray-500" />
                      )}
                    </Button>
                  }
                />
                <div className="mt-10">
                  <Input
                    name="newPassword"
                    type={showPasswords.newPassword ? "text" : "password"}
                    label="New Password"
                    placeholder="Create a strong password"
                    value={formData.newPassword}
                    labelPlacement="outside"
                    onChange={handleInputChange}
                    isInvalid={!!errors.newPassword}
                    errorMessage={errors.newPassword}
                    size="lg"
                    classNames={{
                      input: "text-base",
                      inputWrapper: "h-12",
                    }}
                    endContent={
                      <Button
                        isIconOnly
                        variant="light"
                        size="sm"
                        onPress={() => togglePasswordVisibility("newPassword")}
                      >
                        {showPasswords.newPassword ? (
                          <EyeSlashIcon className="h-5 w-5 text-gray-500" />
                        ) : (
                          <EyeIcon className="h-5 w-5 text-gray-500" />
                        )}
                      </Button>
                    }
                  />
                </div>

                <div className="mt-10">
                  <Input
                    name="confirmNewPassword"
                    type={
                      showPasswords.confirmNewPassword ? "text" : "password"
                    }
                    label="Confirm New Password"
                    placeholder="Re-enter your new password"
                    value={formData.confirmNewPassword}
                    labelPlacement="outside"
                    onChange={handleInputChange}
                    isInvalid={!!errors.confirmNewPassword}
                    errorMessage={errors.confirmNewPassword}
                    size="lg"
                    classNames={{
                      input: "text-base",
                      inputWrapper: "h-12",
                    }}
                    endContent={
                      <Button
                        isIconOnly
                        variant="light"
                        size="sm"
                        onPress={() =>
                          togglePasswordVisibility("confirmNewPassword")
                        }
                      >
                        {showPasswords.confirmNewPassword ? (
                          <EyeSlashIcon className="h-5 w-5 text-gray-500" />
                        ) : (
                          <EyeIcon className="h-5 w-5 text-gray-500" />
                        )}
                      </Button>
                    }
                  />
                </div>
              </div>
            </DrawerBody>
            <DrawerFooter className="border-t p-6">
              <div className="flex justify-end gap-3 w-full">
                <Button
                  variant="bordered"
                  onPress={close}
                  disabled={isSaving}
                  size="lg"
                  className="min-w-24"
                >
                  Cancel
                </Button>
                <Button
                  color="primary"
                  onPress={handleSubmit}
                  isLoading={isSaving}
                  size="lg"
                  className="min-w-32"
                  startContent={
                    !isSaving && <LockClosedIcon className="w-4 h-4" />
                  }
                >
                  {isSaving ? "Updating..." : "Update Password"}
                </Button>
              </div>
            </DrawerFooter>
          </>
        )}
      </DrawerContent>
    </Drawer>
  );
}
