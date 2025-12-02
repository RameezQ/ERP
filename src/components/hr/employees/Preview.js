"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query"; // Add this import
import SecButton from "@/components/ui/SecButton";
import PrimaryButton from "@/components/ui/PrimaryButton";
import ConfettiExplosion from "react-confetti-explosion";
import Success from "../../Success";

export default function Preview({
  title,
  goNext,
  goBack,
  formData,
  isLoading,
  setCurrentStep,
  setFormData,
  departments,
  designations,
  isEdit,
}) {
  const data = formData;
  const [showSuccess, setShowSuccess] = useState(false);
  const [exploding, setExploding] = useState(false);

  // Add these hooks
  const router = useRouter();
  const queryClient = useQueryClient();

  const InfoRow = ({ label, value }) => (
    <div className="flex justify-between items-start py-1">
      <p className="text-gray-600 font-medium w-1/3">{label}</p>
      <p className="text-gray-900 w-2/3">{value || "-"}</p>
    </div>
  );
  console.log("Full Preview data:", data);
  console.log("Education data:", data?.education);
  const handleNext = async () => {
    if (!goNext) return;
    try {
      const ok = await goNext(formData); // expect boolean from submit
      if (!ok) return; // do not show success UI on failure

      await queryClient.invalidateQueries({ queryKey: ["employees"] });
      await queryClient.invalidateQueries({ queryKey: ["useGetAll"] });

      // New employee flow: show success modal + confetti then reset
      setShowSuccess(true);
      setExploding(true);
      setTimeout(() => {
        setFormData({});
        setCurrentStep(1);
        // router.push("/hr/employee");
      }, 2000);
    } catch (err) {
      console.error("Error saving employee:", err);
    }
  };

  const getDepartmentName = (id) => {
    if (!id) return "-";
    const dept = departments.find((d) => d._id === id);
    return dept ? dept.title : id;
  };

  const getDesignationName = (id) => {
    if (!id) return "-";
    const desig = designations.find((d) => d._id === id);
    return desig ? desig.title : id;
  };
  return (
    <div className="max-w-4xl mx-auto p-6 bg-white shadow-md rounded-2xl mt-10 space-y-8">
      <div className="justify-center">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-800">Form Preview</h1>
          <h2 className="text-gray-500">
            Please confirm your details before submission.
          </h2>
        </div>
      </div>
      <h2 className="text-2xl font-bold text-gray-800 border-b pb-2">
        Employee Information
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <InfoRow
          label="Company Name"
          value={
            typeof data.company === "string"
              ? data.company
              : data.company?.companyName || "-"
          }
        />
        <InfoRow
          label="Department"
          value={getDepartmentName(data.department?._id || data.department)}
        />

        <InfoRow
          label="Designation"
          value={getDesignationName(data.designation?._id || data.designation)}
        />
        <InfoRow label="Employee ID" value={data.employeeId} />
        <InfoRow label="DOJ" value={data.joiningDate} />
        <InfoRow label="Gross Salary" value={data.grossSalary} />
      </div>

      <h2 className="text-2xl font-bold text-gray-800 border-b pb-2">
        Personal Information
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <InfoRow label="Full Name" value={data.firstName} />
        <InfoRow label="Father's Name" value={data.fatherName} />
        <InfoRow label="Email" value={data.email} />
        <InfoRow label="Phone" value={data.phone} />
        <InfoRow label="CNIC" value={data.cnic} />
        <InfoRow label="Date of Birth" value={data.dob} />
        <InfoRow label="Blood Group" value={data.bloodGroup} />
        <InfoRow label="Religion" value={data.religion} />
        <InfoRow label="Marital Status" value={data.maritalStatus} />
        <InfoRow label="Address" value={data.address} />
        <InfoRow
          label="Permanent Address"
          value={
            data.permanentAddress
              ? `${data.permanentAddress.street || ""}, ${
                  data.permanentAddress.city || ""
                }, ${data.permanentAddress.province || ""}, ${
                  data.permanentAddress.postalCode || ""
                }`
              : "-"
          }
        />
      </div>

      <h2 className="text-2xl font-bold text-gray-800 border-b pb-2">
        Previous Employment
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-1 ">
        {Array.isArray(data?.employment) &&
          data.employment.map((job, index) => (
            <div key={index} className="rounded-2xl p-4 bg-gray-50 shadow-sm">
              <InfoRow label="Job Title" value={job.jobTitle} />
              <InfoRow label="Duration" value={job.duration} />
              <InfoRow
                label="Organization / Company"
                value={job.organization}
              />
              <InfoRow label="Last Salary" value={job.lastSalary} />
              <InfoRow label="Reason of Leaving" value={job.reasonOfLeaving} />
            </div>
          ))}
      </div>

      <h2 className="text-2xl font-bold text-gray-800 border-b pb-2">
        Emergency Contact
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <InfoRow
          label="Name"
          value={data.emergencyContact?.name || data.emergencyName}
        />
        <InfoRow
          label="Phone"
          value={data.emergencyContact?.phone || data.emergencyPhone}
        />
        <InfoRow
          label="Relation"
          value={data.emergencyContact?.relation || data.emergencyRelation}
        />
      </div>

      <h2 className="text-2xl font-bold text-gray-800 border-b pb-2">
        Education
      </h2>
      <div className="space-y-4">
        {Array.isArray(data?.education) &&
          data.education.map((edu, index) => (
            <div key={index} className="rounded-2xl p-4 bg-gray-50 shadow-sm">
              <InfoRow label="Degree Title" value={edu.degreeTitle} />
              <InfoRow label="Institute" value={edu.instituteName} />
              <InfoRow label="Start Date" value={edu.yearStart} />
              <InfoRow label="End Date" value={edu.yearEnd} />
              <InfoRow label="Grade" value={edu.grade} />
            </div>
          ))}

        <div className="flex justify-between mt-6">
          <SecButton color="primary" onClick={goBack}>
            Back
          </SecButton>
          <PrimaryButton onClick={handleNext} isLoading={isLoading}>
            {isEdit ? "Update" : "Submit"}
          </PrimaryButton>
        </div>
        {showSuccess && (
          <>
            <div className="fixed inset-0 z-50 flex items-center justify-center">
              <Success
                onClose={() => {
                  setShowSuccess(false);
                  setCurrentStep(1);
                }}
              />
              {exploding && (
                <ConfettiExplosion
                  force={0.3}
                  duration={3000}
                  particleCount={150}
                  width={2000}
                />
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
