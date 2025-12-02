"use client";
import React from "react";
import { Input, Form } from "@heroui/react";
import {
  CalendarIcon,
  Building2Icon,
  StickyNoteIcon,
  ClipboardListIcon,
  PlusIcon,
  TrashIcon,
  Wallet,
} from "lucide-react";
import { Formik, FieldArray } from "formik";
import * as Yup from "yup";
import PrimaryButton from "@/components/ui/PrimaryButton";
import SecButton from "@/components/ui/SecButton";
import InputField from "@/components/reports/InputFiled";

const defaultJobs = [
  {
    jobTitle: "Software Engineer",
    duration: "2 years",
    organization: "Tech Soft Pvt Ltd",
    lastSalary: "80,000",
    reasonOfLeaving: "Career growth",
  },
];

const validationSchema = Yup.object().shape({
  previousEmployment: Yup.array().of(
    Yup.object().shape({
      jobTitle: Yup.string().required("Required"),
    })
  ),
});

const PrevEmployment = ({
  title,
  goNext,
  goBack,
  isLoading,
  editingId,
  formData,
  setFormData,
  onSaveAndClose,
}) => {
  // Normalize and sanitize incoming employment data (handles nulls and legacy shapes)
  const normalizeJob = (job) => ({
    jobTitle: job?.jobTitle ?? job?.position ?? "",
  });

  const sanitizedEmployment = Array.isArray(formData?.previousEmployment)
    ? formData.previousEmployment
        .filter((j) => j && typeof j === "object")
        .map(normalizeJob)
    : [];

  const hasAnyEmployment = sanitizedEmployment.some(
    (job) =>
      job?.jobTitle ||
      job?.duration ||
      job?.organization ||
      job?.lastSalary ||
      job?.reasonOfLeaving
  );

  const initialJobs = hasAnyEmployment ? sanitizedEmployment : "";

  return (
    <div>
      {title === "Previous Employment" && (
        <Formik
          initialValues={{ previousEmployment: initialJobs }}
          validationSchema={validationSchema}
          onSubmit={(values) => {
            setFormData((prev) => ({
              ...prev,
              previousEmployment: values.previousEmployment,
            }));
            goNext?.();
          }}
        >
          {({
            values,
            handleChange,
            handleSubmit,
            errors,
            touched,
            validateForm,
            setTouched,
          }) => (
            <Form className="flex flex-col gap-6" onSubmit={handleSubmit}>
              <FieldArray name="previousEmployment">
                {({ push, remove }) => (
                  <>
                    {(values.previousEmployment || []).map((job, index) => {
                      const safeJob = job || {};
                      return (
                        <div
                          key={index}
                          className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4 w-full relative border rounded-xl"
                        >
                          {values.previousEmployment.length > 1 && (
                            <button
                              type="button"
                              onClick={() => remove(index)}
                              className="absolute top-2 right-2 cursor-pointer text-red-500 hover:text-red-700"
                              title="Remove Entry"
                            >
                              <TrashIcon size={18} className="cursor-pointer" />
                            </button>
                          )}

                          <InputField
                            label="Job Title"
                            name={`previousEmployment[${index}].jobTitle`}
                            value={safeJob.jobTitle || ""}
                            onChange={handleChange}
                            placeholder="e.g., Frontend Developer"
                            labelPlacement="outside"
                            startContent={<ClipboardListIcon />}
                            isInvalid={
                              touched.previousEmployment?.[index]?.jobTitle &&
                              !!errors.previousEmployment?.[index]?.jobTitle
                            }
                            errorMessage={
                              touched.previousEmployment?.[index]?.jobTitle &&
                              errors.previousEmployment?.[index]?.jobTitle
                            }
                          />

                          <InputField
                            label="Duration"
                            name={`previousEmployment[${index}].duration`}
                            value={safeJob.duration || ""}
                            onChange={handleChange}
                            placeholder="e.g., Jan 2020 - Dec 2022"
                            labelPlacement="outside"
                            startContent={<CalendarIcon />}
                            isInvalid={
                              touched.previousEmployment?.[index]?.duration &&
                              !!errors.previousEmployment?.[index]?.duration
                            }
                            errorMessage={
                              touched.previousEmployment?.[index]?.duration &&
                              errors.previousEmployment?.[index]?.duration
                            }
                          />

                          <InputField
                            label="Organization / Company"
                            name={`previousEmployment[${index}].organization`}
                            value={safeJob.organization || ""}
                            onChange={handleChange}
                            placeholder="e.g., Arfa Software House"
                            labelPlacement="outside"
                            startContent={<Building2Icon />}
                            isInvalid={
                              touched.previousEmployment?.[index]
                                ?.organization &&
                              !!errors.previousEmployment?.[index]?.organization
                            }
                            errorMessage={
                              touched.previousEmployment?.[index]
                                ?.organization &&
                              errors.previousEmployment?.[index]?.organization
                            }
                          />

                          <InputField
                            label="Last Salary"
                            name={`previousEmployment[${index}].lastSalary`}
                            value={safeJob.lastSalary || ""}
                            onChange={handleChange}
                            placeholder="e.g., 100,000 PKR"
                            labelPlacement="outside"
                            startContent={<Wallet />}
                            isInvalid={
                              touched.previousEmployment?.[index]?.lastSalary &&
                              !!errors.previousEmployment?.[index]?.lastSalary
                            }
                            errorMessage={
                              touched.previousEmployment?.[index]?.lastSalary &&
                              errors.previousEmployment?.[index]?.lastSalary
                            }
                          />

                          <InputField
                            label="Reason of Leaving"
                            name={`previousEmployment[${index}].reasonOfLeaving`}
                            value={safeJob.reasonOfLeaving || ""}
                            onChange={handleChange}
                            placeholder="e.g., Better opportunity"
                            labelPlacement="outside"
                            startContent={<StickyNoteIcon />}
                            isInvalid={
                              touched.previousEmployment?.[index]
                                ?.reasonOfLeaving &&
                              !!errors.previousEmployment?.[index]
                                ?.reasonOfLeaving
                            }
                            errorMessage={
                              touched.previousEmployment?.[index]
                                ?.reasonOfLeaving &&
                              errors.previousEmployment?.[index]
                                ?.reasonOfLeaving
                            }
                          />
                        </div>
                      );
                    })}

                    <div className="w-full flex justify-end px-2">
                      <SecButton
                        type="button"
                        onClick={() =>
                          push({
                            jobTitle: "",
                            duration: "",
                            organization: "",
                            lastSalary: "",
                            reasonOfLeaving: "",
                          })
                        }
                      >
                        <PlusIcon size={18} />
                        Add More Employment
                      </SecButton>
                    </div>
                  </>
                )}
              </FieldArray>

              <div className="flex justify-between md:col-span-2 mt-4 w-full">
                <SecButton color="primary" onClick={goBack}>
                  Back
                </SecButton>
                <div className="flex items-center gap-2">
                  {editingId && (
                    <PrimaryButton
                      type="button"
                      disabled={isLoading}
                      onClick={async () => {
                        const errs = await validateForm();
                        const hasErrors = Object.keys(errs || {}).length > 0;
                        if (hasErrors) {
                          setTouched({
                            previousEmployment: values.previousEmployment.map(
                              () => ({
                                jobTitle: true,
                                duration: true,
                                organization: true,
                                lastSalary: true,
                                reasonOfLeaving: true,
                              })
                            ),
                          });
                          return;
                        }
                        onSaveAndClose &&
                          onSaveAndClose({
                            previousEmployment: values.previousEmployment,
                          });
                      }}
                    >
                      Save
                    </PrimaryButton>
                  )}
                  <PrimaryButton
                    color="primary"
                    type="submit"
                    isLoading={isLoading}
                  >
                    Next
                  </PrimaryButton>
                </div>
              </div>
            </Form>
          )}
        </Formik>
      )}
    </div>
  );
};

export default PrevEmployment;
