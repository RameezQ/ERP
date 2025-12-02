"use client";
import React from "react";
import { Input, Form } from "@heroui/react";
import {
  CalendarIcon,
  GraduationCapIcon,
  Building2Icon,
  MedalIcon,
  PlusIcon,
  TrashIcon,
} from "lucide-react";
import { useFormik } from "formik";
import * as Yup from "yup";
import PrimaryButton from "@/components/ui/PrimaryButton";
import SecButton from "@/components/ui/SecButton";
import InputField from "@/components/reports/InputFiled";

const validationSchema = Yup.object().shape({
  education: Yup.array().of(
    Yup.object().shape({
      degreeTitle: Yup.string().required("Required"),
    })
  ),
});

const EducationInfo = ({
  title,
  goNext,
  isLoading,
  goBack,
  setFormData,
  editingId,
  formData,
  onSaveAndClose,
}) => {
  const initialEducations = formData?.education?.length
    ? formData.education.map((edu) => ({
        ...edu,
        yearStart: edu.yearStart ? edu.yearStart.slice(0, 10) : "",
        yearEnd: edu.yearEnd ? edu.yearEnd.slice(0, 10) : "",
      }))
    : [];

  const formik = useFormik({
    initialValues: { education: initialEducations },
    validationSchema,
    onSubmit: (values) => {
      setFormData((prev) => ({
        ...prev,
        education: values.education,
      }));
      goNext?.();
    },
  });

  const addEducation = () => {
    formik.setFieldValue("education", [
      ...formik.values.education,
      {
        degreeTitle: "",
        yearStart: "",
        yearEnd: "",
        grade: "",
        instituteName: "",
      },
    ]);
  };

  const removeEducation = (index) => {
    const updated = [...formik.values.education];
    updated.splice(index, 1);
    formik.setFieldValue("education", updated);
  };

  return (
    <div>
      {title === "Education Info" && (
        <Form className="flex flex-col gap-6" onSubmit={formik.handleSubmit}>
          {formik.values.education.length > 0 ? (
            formik.values.education.map((edu, index) => (
              <div
                key={index}
                className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4 w-full relative">
                {formik.values.education.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeEducation(index)}
                    className="absolute top-2 right-2 text-red-500 hover:text-red-700 cursor-pointer"
                    title="Remove Entry">
                    <TrashIcon size={18} className="cursor-pointer" />
                  </button>
                )}
                <InputField
                  label="Degree Title"
                  name={`education[${index}].degreeTitle`}
                  value={edu.degreeTitle}
                  onChange={formik.handleChange}
                  placeholder="e.g., B.Sc. Computer Science"
                  labelPlacement="outside"
                  startContent={<GraduationCapIcon />}
                  isInvalid={
                    formik.touched.education?.[index]?.degreeTitle &&
                    !!formik.errors.education?.[index]?.degreeTitle
                  }
                  errorMessage={formik.errors.education?.[index]?.degreeTitle}
                />
                <InputField
                  label="Year Start"
                  type="date"
                  name={`education[${index}].yearStart`}
                  value={edu.yearStart}
                  onChange={formik.handleChange}
                  labelPlacement="outside"
                  startContent={<CalendarIcon />}
                  isInvalid={
                    formik.touched.education?.[index]?.yearStart &&
                    !!formik.errors.education?.[index]?.yearStart
                  }
                  errorMessage={formik.errors.education?.[index]?.yearStart}
                />
                <InputField
                  label="Year End"
                  type="date"
                  name={`education[${index}].yearEnd`}
                  value={edu.yearEnd}
                  onChange={formik.handleChange}
                  labelPlacement="outside"
                  startContent={<CalendarIcon />}
                  isInvalid={
                    formik.touched.education?.[index]?.yearEnd &&
                    !!formik.errors.education?.[index]?.yearEnd
                  }
                  errorMessage={formik.errors.education?.[index]?.yearEnd}
                />
                <InputField
                  label="Grade / Division / CGPA"
                  name={`education[${index}].grade`}
                  value={edu.grade}
                  onChange={formik.handleChange}
                  placeholder="e.g., 3.8 CGPA / First Division"
                  labelPlacement="outside"
                  startContent={<MedalIcon />}
                  isInvalid={
                    formik.touched.education?.[index]?.grade &&
                    !!formik.errors.education?.[index]?.grade
                  }
                  errorMessage={formik.errors.education?.[index]?.grade}
                />
                <InputField
                  label="Institute Name"
                  name={`education[${index}].instituteName`}
                  value={edu.instituteName}
                  onChange={formik.handleChange}
                  placeholder="e.g., University of Lahore"
                  labelPlacement="outside"
                  startContent={<Building2Icon />}
                  isInvalid={
                    formik.touched.education?.[index]?.instituteName &&
                    !!formik.errors.education?.[index]?.instituteName
                  }
                  errorMessage={formik.errors.education?.[index]?.instituteName}
                />
              </div>
            ))
          ) : (
            <p className="text-gray-500 text-sm px-2">
              No education records added yet.
            </p>
          )}

          <div className="w-full flex justify-end px-2">
            <SecButton type="button" onClick={addEducation}>
              <PlusIcon size={18} />
              Add Education
            </SecButton>
          </div>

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
                    const errs = await formik.validateForm();
                    const hasErrors = Object.keys(errs || {}).length > 0;
                    if (hasErrors) {
                      formik.setTouched(
                        Object.fromEntries(
                          Object.keys(errs).map((k) => [k, true])
                        )
                      );
                      return;
                    }
                    onSaveAndClose &&
                      onSaveAndClose({ education: formik.values.education });
                  }}>
                  Save
                </PrimaryButton>
              )}
              <PrimaryButton
                color="primary"
                type="submit"
                isLoading={isLoading}>
                Next
              </PrimaryButton>
            </div>
          </div>
        </Form>
      )}
    </div>
  );
};

export default EducationInfo;
