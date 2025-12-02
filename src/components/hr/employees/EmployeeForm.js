"use client";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { addToast, Spinner, Tooltip } from "@heroui/react";
import { ListLayout } from "@/components/layouts";
import { Stepper } from "@/components/ui";
import {
  PersonalInfo,
  EmployeeInfo,
  EducationInfo,
  DocUpload,
  PrevEmployment,
  Preview,
} from "@/components/hr/employees";

import { toast } from "sonner";
import apiClient from "@/lib/api/apiClient";
import { employeeData } from "@/utils/metaData";
import { useEmployees } from "@/hooks/useCrud";

const AddEmployeePage = ({ id, isHeaderShow = true }) => {
  const [formData, setFormData] = useState({});
  const [currentStep, setCurrentStep] = useState(1);
  const [employee, setEmployee] = useState([]);
  const [inputValue, setInputValue] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [departments, setDepartments] = useState([]);
  const [designations, setDesignations] = useState([]);
  const [companies, setCompanies] = useState([]);

  const employeeId = id;
  const router = useRouter();

  // Fetch employees data for export functionality
  const { useGetAll } = useEmployees();
  const { data: employeesData, isLoading: employeesLoading } = useGetAll({
    page: 1,
    pageSize: 1000,
  });

  const employees = employeesData?.employees || [];

  useEffect(() => {
    if (employeeId) {
      setLoading(true);
      fetch(`/api/employee/${employeeId}`)
        .then((res) => res.json())
        .then((data) => {
          const normalized = {
            ...data,
            previousEmployment: Array.isArray(data?.previousEmployment)
              ? data.previousEmployment
              : data?.previousEmployment,
          };
          setFormData(normalized);
          setEditingId(employeeId);
        })
        .catch((err) => {
          console.error("Failed to fetch employee:", err);
          toast.error("Failed to load employee data. Please try again.");
        })
        .finally(() => setLoading(false));
    }
  }, [employeeId]);
  async function handleSubmit(dataOverride) {
    setIsLoading(true);
    try {
      if (editingId) {
        const payload = dataOverride ?? {
          ...formData,
          isEmployeeFill: !isHeaderShow && currentStep === 6 ? true : false,
        };
        console.log(payload);

        const res = await apiClient.put(
          isHeaderShow
            ? `employee/${editingId}`
            : `employee/linkForm/${editingId}`,
          payload
        );
        const updated = res.data.result;
        setEmployee((prev) =>
          prev.map((item) => (item._id === editingId ? updated : item))
        );
        toast.success(res.data.message);
        if (res.data.success) {
          return true; // success
        } else if (res.data.error) {
          toast.error(res.data.message || "Failed to update employee.");
          return false; // failure
        }
      } else {
        const payload = dataOverride ?? { ...formData, isHeaderShow };
        const res = await fetch(
          isHeaderShow ? "/api/employee" : "/api/employee/linkForm",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          }
        );

        if (!res.ok) {
          throw new Error(`HTTP ${res.status}: ${res.statusText}`);
        }

        const saved = await res.json();
        if (saved.success) {
          setEmployee((prev) => [saved.result, ...prev]);
          addToast({ title: "Successfully Saved", color: "success" });
          return true;
        } else {
          toast.error(
            saved.message || "Failed to save employee. Please try again."
          );
          return false;
        }
      }
    } catch (err) {
      console.error("Submit failed", err);
      console.log("test error", err?.response?.data?.details);
      toast.error(
        err?.response?.data?.details,
        "Failed to save employee data. Please check all required fields and try again."
      );
      return false;
    } finally {
      setIsLoading(false);
    }
    setInputValue("");
  }

  const handleSaveAndClose = async (patch = {}) => {
    try {
      const merged = { ...formData, ...patch };
      const res = await handleSubmit(merged);
      if (res && currentStep === 6 && isHeaderShow === false) {
        router.back();
      }
    } catch (e) {
      console.error("Save & Close failed", e);
      toast.error("Failed to save and close. Please try again.");
    }
  };

  if (!isHeaderShow && formData?.isEmployeeFill && !loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50 px-4">
        <div className="bg-white shadow-lg rounded-2xl p-8 max-w-md w-full text-center">
          <h2 className="text-xl font-semibold text-red-600 mb-3">
            Link Expired
          </h2>
          <p className="text-gray-600">
            This employee form has already been filled and cannot be accessed
            again.
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      <ListLayout
        metaData={employeeData}
        isForm={true}
        isEdit={id}
        showBack={true}
        showHome={true}
        isHeaderShow={isHeaderShow}
        isRefresh={false}
        actions={<div className="flex items-center gap-3"></div>}
      >
        <div className="m-5">
          {loading ? (
            <div className="flex justify-center items-center min-h-[400px]">
              <Spinner size="lg" />
            </div>
          ) : (
            <Stepper
              currentStep={currentStep}
              isLoading={isLoading}
              onStepChange={(m) => setCurrentStep(m + 1)}
              steps={[
                {
                  label: "Personal Info",
                  hideNavigation: true,
                  content: (goNext, goBack) => (
                    <PersonalInfo
                      title="Personal Info"
                      goNext={goNext}
                      setFormData={setFormData}
                      editingId={editingId}
                      formData={formData}
                      onSaveAndClose={handleSaveAndClose}
                      isLoading={isLoading}
                    />
                  ),
                },
                {
                  label: "Employee Info",
                  hideNavigation: true,
                  content: (goNext, goBack) => (
                    <EmployeeInfo
                      title="Employee Info"
                      goNext={goNext}
                      goBack={goBack}
                      setFormData={setFormData}
                      editingId={editingId}
                      formData={formData}
                      setDepartments={setDepartments}
                      setDesignations={setDesignations}
                      setCompanies={setCompanies}
                      onSaveAndClose={handleSaveAndClose}
                      isLoading={isLoading}
                      isEmployeeIdShow={isHeaderShow}
                      employees={employees}
                    />
                  ),
                },
                {
                  label: "Education Info",
                  hideNavigation: true,
                  content: (goNext, goBack) => (
                    <EducationInfo
                      title="Education Info"
                      goNext={goNext}
                      goBack={goBack}
                      setFormData={setFormData}
                      editingId={editingId}
                      formData={formData}
                      onSaveAndClose={handleSaveAndClose}
                      isLoading={isLoading}
                    />
                  ),
                },
                {
                  label: "Upload Document",
                  hideNavigation: true,
                  content: (goNext, goBack) => (
                    <DocUpload
                      title="Document Upload"
                      goNext={goNext}
                      goBack={goBack}
                      setFormData={setFormData}
                      editingId={editingId}
                      formData={formData}
                      onSaveAndClose={handleSaveAndClose}
                      isLoading={isLoading}
                    />
                  ),
                },
                {
                  label: "past experience",
                  hideNavigation: true,
                  content: (goNext, goBack) => (
                    <PrevEmployment
                      title="Previous Employment"
                      goNext={goNext}
                      goBack={goBack}
                      setFormData={setFormData}
                      editingId={editingId}
                      formData={formData}
                      onSaveAndClose={handleSaveAndClose}
                      isLoading={isLoading}
                    />
                  ),
                },
                {
                  label: "Preview",
                  hideNavigation: true,
                  content: (goNext, goBack) => (
                    <Preview
                      title="Success"
                      goNext={() => handleSubmit()}
                      goBack={goBack}
                      isLoading={isLoading}
                      setFormData={setFormData}
                      formData={formData}
                      setCurrentStep={setCurrentStep}
                      isEdit={!!editingId}
                      departments={departments}
                      designations={designations}
                      companies={companies}
                    />
                  ),
                },
              ]}
            />
          )}
        </div>
      </ListLayout>
    </>
  );
};
const EmployeeForm = ({ id, isHeaderShow }) => {
  return <AddEmployeePage id={id} isHeaderShow={isHeaderShow} />;
};

export default EmployeeForm;
