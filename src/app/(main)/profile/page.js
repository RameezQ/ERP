"use client";
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  UserCircleIcon,
  PencilIcon,
  BuildingOfficeIcon,
  EnvelopeIcon,
  PhoneIcon,
  MapPinIcon,
  KeyIcon,
  BanknotesIcon,
} from "@heroicons/react/24/outline";
import { useAuth } from "@/lib/useAuth";
import { useCompanyContext } from "@/providers/CompanyProvider";
import { getInitials } from "@/lib/utils";
import EditPersonalInfo from "@/components/profile/EditPersonalInfo";
import ChangePassword from "@/components/profile/ChangePassword";
import { toast } from "sonner";

export default function ProfilePage() {
  const { user, loading: userLoading } = useAuth();
  const { currentCompany } = useCompanyContext();

  const [userData, setUserData] = useState(null);
  const [userDataLoading, setUserDataLoading] = useState(false);
  const [userDataError, setUserDataError] = useState(null);

  // Fetch user data when user.id is available
  const fetchUserData = async (userId) => {
    if (!userId) return;

    try {
      setUserDataLoading(true);
      setUserDataError(null);

      const response = await fetch(`/api/users/${userId}`);
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP Error: ${response.status}`);
      }

      const data = await response.json();
      setUserData(data);
    } catch (error) {
      setUserDataError(error);
    } finally {
      setUserDataLoading(false);
    }
  };

  useEffect(() => {
    if (user?.id) {
      fetchUserData(user.id);
    }
  }, [user?.id]);

  const refetchUserData = () => {
    if (user?.id) {
      fetchUserData(user.id);
    }
  };

  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  // Loading state
  if ((userLoading && !user) || (user?.id && userDataLoading && !userData)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // Unauthorized or error state
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100">
        <p className="text-gray-600">Please log in to view your profile.</p>
      </div>
    );
  }

  // Error fetching user data
  if (userDataError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100">
        <div className="text-center">
          <p className="text-red-600 mb-4">
            Error loading user profile: {userDataError.message}
          </p>
          <button
            onClick={() => refetchUserData()}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
            Retry
          </button>
        </div>
      </div>
    );
  }

  // Use detailed user data if available, fallback to auth user
  const displayUser = userData || user;

  // Helper to safely get avatar URL
  const getAvatarUrl = (avatarArray) => {
    return avatarArray?.url || null;
  };

  const handleSave = async (formData) => {
    setIsSaving(true);
    try {
      const response = await fetch("/api/user/profile", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      const result = await response.json();

      if (!response.ok) {
        const errorMsg =
          result.error || result.details || "Failed to update profile";
        throw new Error(errorMsg);
      }

      await refetchUserData();
      toast.success("Profile updated successfully!");
      setIsEditing(false);
    } catch (error) {
      console.error("Error updating profile:", error);
      toast.error(
        error.message || "Failed to update profile. Please try again."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handlePasswordChange = async (passwordData) => {
    setIsSaving(true);
    setError("");

    try {
      const response = await fetch("/api/user/change-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(passwordData),
      });

      const result = await response.json();

      if (!response.ok) {
        const errorMsg = result.error || "Failed to change password";
        setError(errorMsg);
        throw new Error(errorMsg);
      }

      toast.success("Password changed successfully!");
      setIsChangingPassword(false);
    } catch (error) {
      console.error("Password change error:", error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
  };

  // If editing mode, show the EditPersonalInfo component
  if (isEditing) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 ">
        <div className="max-w-5xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900">Edit Profile</h1>
            <p className="mt-2 text-sm text-gray-600">
              Update your personal information
            </p>
          </motion.div>

          <EditPersonalInfo
            user={userData || user}
            onSave={handleSave}
            onCancel={handleCancel}
            isLoading={isSaving}
          />
        </div>
      </div>
    );
  }

  // InfoCard Component
  const InfoCard = ({ icon: Icon, label, value, fullWidth = false }) => {
    if (!value) return null;
    return (
      <div className={`${fullWidth ? "col-span-2" : ""}`}>
        <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-200">
          <div className="flex items-start space-x-3">
            <div className="flex-shrink-0 ">
              <Icon className="h-5 w-5 text-blue-600" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                {label}
              </p>
              <p className="text-sm font-semibold text-gray-900 break-words">
                {value}
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Section Component
  const Section = ({ title, children, className = "" }) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`bg-white rounded-2xl shadow-sm border border-gray-200 p-6 ${className}`}>
      <h2 className="text-xl font-bold text-blue-600 mb-6 flex items-center">
        {title}
      </h2>
      {children}
    </motion.div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="max-w-7xl mx-auto">
        {/* Header Card with Avatar */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden mb-6">
          <div className="relative bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 h-36">
            <div className="absolute inset-0 bg-black opacity-10"></div>

            {/* Action Buttons */}
            <div className="absolute top-6 right-6 flex space-x-3">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setIsChangingPassword(true)}
                className="flex items-center cursor-pointer space-x-2 bg-white/90 backdrop-blur-sm text-gray-700 px-4 py-2.5 rounded-xl shadow-lg hover:bg-white transition-all duration-200">
                <KeyIcon className="h-4 w-4" />
                <span className="text-sm font-medium">Change Password</span>
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setIsEditing(true)}
                className="flex items-center space-x-2 cursor-pointer bg-white/90 backdrop-blur-sm text-gray-700 px-4 py-2.5 rounded-xl shadow-lg hover:bg-white transition-all duration-200">
                <PencilIcon className="h-4 w-4" />
                <span className="text-sm font-medium">Edit Profile</span>
              </motion.button>
            </div>
          </div>

          {/* Profile Info Section */}
          <div className="relative px-8 pb-8">
            <div className="flex flex-col md:flex-row md:items-end md:space-x-6">
              {/* Avatar */}
              <div className="-mt-20 mb-4 md:mb-0">
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.2 }}
                  className="relative">
                  {getAvatarUrl(displayUser.avatar) ? (
                    <img
                      src={getAvatarUrl(displayUser.avatar)}
                      alt={displayUser.name || "User"}
                      className="h-40 w-40 rounded-2xl ring-4 ring-white object-cover shadow-xl"
                      onError={(e) => (e.currentTarget.style.display = "none")}
                    />
                  ) : (
                    <div className="h-40 w-40 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white text-5xl font-bold ring-4 ring-white shadow-xl">
                      {getInitials(displayUser.name || "User")}
                    </div>
                  )}
                  <div className="absolute -bottom-2 -right-2 bg-green-500 h-8 w-8 rounded-full border-4 border-white"></div>
                </motion.div>
              </div>

              {/* Name and Basic Info */}
              <div className="flex-1">
                <h1 className="text-3xl font-bold text-gray-900 mb-2">
                  {displayUser.name || displayUser.firstName}
                </h1>
                <div className="flex flex-wrap gap-4 text-sm text-gray-600">
                  <div className="flex items-center space-x-2">
                    <EnvelopeIcon className="h-4 w-4 text-gray-400" />
                    <span>{displayUser.email}</span>
                  </div>
                  {displayUser.phone && (
                    <div className="flex items-center space-x-2">
                      <PhoneIcon className="h-4 w-4 text-gray-400" />
                      <span>{displayUser.phone}</span>
                    </div>
                  )}
                  {currentCompany?.companyName && (
                    <div className="flex items-center space-x-2">
                      <BuildingOfficeIcon className="h-4 w-4 text-gray-400" />
                      <span>{currentCompany.companyName}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Personal Details */}
          <div className="lg:col-span-2 space-y-8">
            {/* Personal Information */}
            <Section title="Personal Information">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <InfoCard
                  icon={UserCircleIcon}
                  label="Full Name"
                  value={displayUser.name || displayUser.firstName}
                />
                {displayUser.fatherName && (
                  <InfoCard
                    icon={UserCircleIcon}
                    label="Father's Name"
                    value={displayUser.fatherName}
                  />
                )}
                <InfoCard
                  icon={EnvelopeIcon}
                  label="Email"
                  value={displayUser.email}
                />
                <InfoCard
                  icon={PhoneIcon}
                  label="Phone"
                  value={displayUser.phone || "Not provided"}
                />
                {displayUser.cnic && (
                  <InfoCard
                    icon={UserCircleIcon}
                    label="CNIC"
                    value={displayUser.cnic}
                  />
                )}
                {displayUser.dob && (
                  <InfoCard
                    icon={UserCircleIcon}
                    label="Date of Birth"
                    value={new Date(displayUser.dob).toLocaleDateString()}
                  />
                )}
                {displayUser.religion && (
                  <InfoCard
                    icon={UserCircleIcon}
                    label="Religion"
                    value={displayUser.religion}
                  />
                )}
                {displayUser.maritalStatus && (
                  <InfoCard
                    icon={UserCircleIcon}
                    label="Marital Status"
                    value={displayUser.maritalStatus}
                  />
                )}
                {displayUser.bloodGroup && (
                  <InfoCard
                    icon={UserCircleIcon}
                    label="Blood Group"
                    value={displayUser.bloodGroup}
                  />
                )}
              </div>

              {/* Skills */}
              {displayUser.skills && displayUser.skills.length > 0 && (
                <div className="mt-6">
                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-3">
                    Skills
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {displayUser.skills.map((skill, index) => (
                      <motion.span
                        key={index}
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: index * 0.05 }}
                        className="px-4 py-2 bg-gradient-to-r from-blue-50 to-indigo-50 text-blue-700 rounded-lg text-sm font-medium border border-blue-100">
                        {skill}
                      </motion.span>
                    ))}
                  </div>
                </div>
              )}

              {/* Signature */}
              {displayUser?.signature && (
                <div className="mt-6">
                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-3">
                    Signature
                  </p>
                  <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                    <img
                      src={(() => {
                        const sig = displayUser?.signature;
                        return typeof sig === "string"
                          ? sig
                          : sig?.url || sig?.dataUrl;
                      })()}
                      alt="Signature"
                      className="max-h-24"
                    />
                  </div>
                </div>
              )}
            </Section>

            {/* Address Information */}
            {displayUser.permanentAddress && (
              <Section title="Address Information">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {displayUser.permanentAddress.street && (
                    <InfoCard
                      icon={MapPinIcon}
                      label="Street Address"
                      value={displayUser.permanentAddress.street}
                      fullWidth
                    />
                  )}
                  {displayUser.permanentAddress.city && (
                    <InfoCard
                      icon={MapPinIcon}
                      label="City"
                      value={displayUser.permanentAddress.city}
                    />
                  )}
                  {displayUser.permanentAddress.state && (
                    <InfoCard
                      icon={MapPinIcon}
                      label="State/Province"
                      value={displayUser.permanentAddress.state}
                    />
                  )}
                  {displayUser.permanentAddress.postalCode && (
                    <InfoCard
                      icon={MapPinIcon}
                      label="Postal Code"
                      value={displayUser.permanentAddress.postalCode}
                    />
                  )}
                </div>
              </Section>
            )}
          </div>

          {/* Right Column - Additional Info */}
          <div className="space-y-8">
            {/* Emergency Contact */}
            {displayUser.emergencyContact && (
              <Section title="Emergency Contact">
                <div className="space-y-4">
                  {displayUser.emergencyContact.name && (
                    <InfoCard
                      icon={UserCircleIcon}
                      label="Contact Name"
                      value={displayUser.emergencyContact.name}
                    />
                  )}
                  {displayUser.emergencyContact.phone && (
                    <InfoCard
                      icon={PhoneIcon}
                      label="Phone Number"
                      value={displayUser.emergencyContact.phone}
                    />
                  )}
                  {displayUser.emergencyContact.relation && (
                    <InfoCard
                      icon={UserCircleIcon}
                      label="Relation"
                      value={displayUser.emergencyContact.relation}
                    />
                  )}
                </div>
              </Section>
            )}

            {/* Bank Details */}
            {displayUser.bankDetails && (
              <Section title="Bank Details">
                <div className="space-y-4">
                  {displayUser.bankDetails.accountHolderName && (
                    <InfoCard
                      icon={UserCircleIcon}
                      label="Account Holder"
                      value={displayUser.bankDetails.accountHolderName}
                    />
                  )}
                  {displayUser.bankDetails.accountNumber && (
                    <InfoCard
                      icon={BuildingOfficeIcon}
                      label="Account Number"
                      value={displayUser.bankDetails.accountNumber}
                    />
                  )}
                  {displayUser.bankDetails.bankName && (
                    <InfoCard
                      icon={BanknotesIcon}
                      label="Bank Name"
                      value={displayUser.bankDetails.bankName}
                    />
                  )}
                </div>
              </Section>
            )}

            {/* Company Information */}
            <Section title="Company Information">
              <div className="space-y-4">
                <InfoCard
                  icon={BuildingOfficeIcon}
                  label="Company Name"
                  value={currentCompany?.companyName || "No company selected"}
                />
                {currentCompany?.email && (
                  <InfoCard
                    icon={EnvelopeIcon}
                    label="Company Email"
                    value={currentCompany.email}
                  />
                )}
              </div>
            </Section>
          </div>
        </div>
      </div>

      {/* Change Password Modal */}
      {isChangingPassword && (
        <ChangePassword
          isOpen={isChangingPassword}
          onClose={() => setIsChangingPassword(false)}
          onSave={handlePasswordChange}
        />
      )}
    </div>
  );
}
