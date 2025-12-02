"use client";
import React from "react";
import {
  Input,
  RadioGroup,
  Radio,
  Form,
  SelectItem,
  Select,
} from "@heroui/react";
import {
  MailIcon,
  UserIcon,
  HomeIcon,
  PhoneIcon,
  CalendarIcon,
  FingerprintIcon,
  ShieldCheckIcon,
  ClipboardSignatureIcon,
  HeartPulse,
  GraduationCap,
} from "lucide-react";
import { useFormik } from "formik";
import * as Yup from "yup";
import PrimaryButton from "@/components/ui/PrimaryButton";
import SecButton from "@/components/ui/SecButton";
import { bloodGroups } from "@/constants";
import { useSkills } from "@/hooks/useCrud";
import InputField from "@/components/reports/InputFiled";

const PersonalInfo = ({
  title,
  goNext,
  formData,
  goBack,
  setFormData,
  editingId,
  onSaveAndClose,
  isLoading = false,
}) => {
  const formik = useFormik({
    initialValues: {
      firstName: formData.firstName || "",
      fatherName: formData.fatherName || "",
      email: formData.email || "",
      // address: formData.address || "",
      permanentAddress: formData.permanentAddress || "",
      cnic: formData.cnic || "",
      dob: formData.dob ? formData.dob.slice(0, 10) : "",
      phone: formData.phone || "",
      religion: formData.religion || "",
      maritalStatus: formData.maritalStatus || "",
      bloodGroup: formData.bloodGroup || "",
      skills: formData.skills || [],
      emergencyName: formData.emergencyContact?.name || "",
      emergencyPhone: formData.emergencyContact?.phone || "",
      emergencyRelation: formData.emergencyContact?.relation || "",
      bankDetails: {
        accountHolderName: formData.bankDetails?.accountHolderName || "",
        bankName: formData.bankDetails?.bankName || "",
        accountNumber: formData.bankDetails?.accountNumber || "",
      },
    },
    validationSchema: Yup.object({
      firstName: Yup.string().required("This field is required"),
      email: Yup.string()
        .email("Invalid email")
        .required("This field is required"),
      cnic: Yup.string().required("This field is required"),
      dob: Yup.string().required("This field is required"),
      // address: Yup.string().required("This field is required"),
      phone: Yup.string().required("This field is required"),
      maritalStatus: Yup.string().required("This field is required"),
      bloodGroup: Yup.string().required("This field is required"),
      emergencyName: Yup.string().required("This field is required"),
      emergencyPhone: Yup.string().required("This field is required"),
    }),
    onSubmit: (values) => {
      const { emergencyName, emergencyPhone, emergencyRelation, ...rest } =
        values;
      setFormData((prev) => ({
        ...prev,
        ...rest,
        emergencyContact: {
          name: emergencyName,
          phone: emergencyPhone,
          relation: emergencyRelation,
        },
      }));
      goNext?.(values);
    },
  });

  // Load skills for multi-select
  const { useGetAll: useGetSkills } = useSkills();
  const { data: skillsData } = useGetSkills();
  const availableSkills = skillsData?.skills || [];

  return (
    <div>
      <Form
        className="grid grid-cols-1 md:grid-cols-2 gap-4"
        onSubmit={formik.handleSubmit}
      >
        <h1 className="text-xl font-bold mb-2 md:col-span-2 text-gray-600">
          Personal Information
        </h1>

        <InputField
          required
          label="Name"
          name="firstName"
          labelPlacement="outside"
          placeholder="Full Name"
          value={formik.values.firstName}
          onChange={formik.handleChange}
          startContent={<UserIcon />}
          isInvalid={formik.touched.firstName && !!formik.errors.firstName}
          errorMessage={formik.touched.firstName && formik.errors.firstName}
        />

        <InputField
          label="Father Name"
          name="fatherName"
          labelPlacement="outside"
          placeholder="Father's Name"
          value={formik.values.fatherName}
          onChange={formik.handleChange}
          startContent={<UserIcon />}
        />

        <InputField
          required
          label="Email"
          type="email"
          name="email"
          labelPlacement="outside"
          placeholder="you@example.com"
          value={formik.values.email}
          onChange={formik.handleChange}
          startContent={<MailIcon />}
          isInvalid={formik.touched.email && !!formik.errors.email}
          errorMessage={formik.touched.email && formik.errors.email}
        />

        {/* <Input
          label="ID"
          name="id"
          labelPlacement="outside"
          placeholder="Employee ID"
          value={formik.values.id}
          onChange={formik.handleChange}
          startContent={<ClipboardSignatureIcon />}
        /> */}

        {/* <Input
          isRequired
          label="Address"
          name="address"
          labelPlacement="outside"
          placeholder="Current Address"
          value={formik.values.address}
          onChange={formik.handleChange}
          startContent={<HomeIcon />}
          isInvalid={formik.touched.address && !!formik.errors.address}
          errorMessage={formik.touched.address && formik.errors.address}
        /> */}
        <InputField
          label="Street Address"
          labelPlacement="outside"
          placeholder="e.g. 123 Main Street"
          {...formik.getFieldProps("permanentAddress.street")}
          isInvalid={
            !!formik.errors?.permanentAddress?.street &&
            formik.touched?.permanentAddress?.street
          }
          errorMessage={formik.errors?.permanentAddress?.street}
        />
        <InputField
          label="City"
          labelPlacement="outside"
          placeholder="e.g. Lahore"
          {...formik.getFieldProps("permanentAddress.city")}
          isInvalid={
            !!formik.errors?.permanentAddress?.city &&
            formik.touched?.permanentAddress?.city
          }
          errorMessage={formik.errors?.permanentAddress?.city}
        />
        <InputField
          label="state"
          labelPlacement="outside"
          placeholder="e.g. Punjab"
          {...formik.getFieldProps("permanentAddress.state")}
          isInvalid={
            !!formik.errors?.permanentAddress?.state &&
            formik.touched?.permanentAddress?.state
          }
          errorMessage={formik.errors?.permanentAddress?.state}
        />
        <InputField
          label="Postal Code"
          labelPlacement="outside"
          placeholder="e.g. 54000"
          {...formik.getFieldProps("permanentAddress.postalCode")}
          isInvalid={
            !!formik.errors?.permanentAddress?.postalCode &&
            formik.touched?.permanentAddress?.postalCode
          }
          errorMessage={formik.errors?.permanentAddress?.postalCode}
        />

        <InputField
          required
          label="CNIC"
          name="cnic"
          labelPlacement="outside"
          placeholder="12345-1234567-1"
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
          startContent={<FingerprintIcon />}
          isInvalid={
            formik.touched.cnic &&
            (!/^\d{5}-\d{7}-\d{1}$/.test(formik.values.cnic) ||
              !!formik.errors.cnic)
          }
          errorMessage={
            formik.touched.cnic &&
            (!/^\d{5}-\d{7}-\d{1}$/.test(formik.values.cnic)
              ? "Invalid CNIC format (e.g. 12345-1234567-1)"
              : formik.errors.cnic)
          }
          maxLength={15}
        />

        <InputField
          required
          type="date"
          name="dob"
          label="Date of Birth"
          labelPlacement="outside"
          value={formik.values.dob}
          onChange={formik.handleChange}
          startContent={<CalendarIcon />}
          isInvalid={formik.touched.dob && !!formik.errors.dob}
          errorMessage={formik.touched.dob && formik.errors.dob}
        />

        <InputField
          required
          label="Phone No"
          name="phone"
          labelPlacement="outside"
          placeholder="+92 300 1234567"
          value={formik.values.phone}
          onChange={formik.handleChange}
          startContent={<PhoneIcon />}
          isInvalid={formik.touched.phone && !!formik.errors.phone}
          errorMessage={formik.touched.phone && formik.errors.phone}
        />

        <InputField
          label="Religion"
          name="religion"
          labelPlacement="outside"
          placeholder="Religion"
          value={formik.values.religion}
          onChange={formik.handleChange}
          startContent={<ShieldCheckIcon />}
        />

        {/* Skills multi-select */}
        <Select
          label="Skills"
          labelPlacement="outside"
          selectionMode="multiple"
          disallowEmptySelection={false}
          selectedKeys={new Set(formik.values.skills || [])}
          classNames={{
            label: "!text-gray-600",
            trigger:
              "h-[32px] rounded-lg border  border-gray-300 bg-white px-3 text-gray-700 text-sm shadow-sm hover:border-blue-400 focus:ring-2 focus:ring-blue-200 transition",
            value: "text-sm font-medium text-gray-700",
            listbox: "rounded-lg shadow-lg bg-white p-1 text-sm",
            item: "px-3 py-2 text-gray-600 hover:bg-blue-50 hover:text-blue-600 rounded-md cursor-pointer transition",
          }}
          onSelectionChange={(keys) => {
            const arr =
              keys === "all"
                ? availableSkills.map((s) => s.title)
                : Array.from(keys ?? []);
            formik.setFieldValue("skills", arr);
          }}
          startContent={<GraduationCap />}
          placeholder="Select skills"
          className="w-full"
        >
          {availableSkills.map((s) => (
            <SelectItem className="text-gray-600" key={s.title} value={s.title}>
              {s.title}
            </SelectItem>
          ))}
        </Select>

        <div className="md:col-span-2 flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <label className="block text-sm font-medium text-black mb-2">
              Marital Status
            </label>
            <RadioGroup
              orientation="horizontal"
              className="text-gray-600"
              value={formik.values.maritalStatus}
              onValueChange={(val) =>
                formik.setFieldValue("maritalStatus", val)
              }
            >
              <Radio className="!text-gray-600" value="Single">
                Single
              </Radio>
              <Radio value="Married">Married</Radio>
              <Radio value="Divorced">Divorced</Radio>
            </RadioGroup>
            {formik.touched.maritalStatus && formik.errors.maritalStatus && (
              <p className="text-red-500 text-sm mt-1">
                {formik.errors.maritalStatus}
              </p>
            )}
          </div>

          <div className="flex-1">
            <Select
              label="Blood Group"
              classNames={{
                label: "!text-gray-600",
                trigger:
                  "h-[32px] rounded-lg border  border-gray-300 bg-white px-3 text-gray-700 text-sm shadow-sm hover:border-blue-400 focus:ring-2 focus:ring-blue-200 transition",
                value: "text-sm font-medium text-gray-700",
                listbox: "rounded-lg shadow-lg bg-white p-1 text-sm",
                item: "px-3 py-2 text-gray-600 hover:bg-blue-50 hover:text-blue-600 rounded-md cursor-pointer transition",
              }}
              labelPlacement="outside"
              selectedKeys={[formik.values.bloodGroup]}
              onChange={(e) =>
                formik.setFieldValue("bloodGroup", e?.target?.value ?? "")
              }
              startContent={<HeartPulse />}
            >
              {bloodGroups.map((group) => (
                <SelectItem
                  className="text-gray-600"
                  key={group.value}
                  value={group.value}
                >
                  {group.label}
                </SelectItem>
              ))}
            </Select>
            {formik.touched.bloodGroup && formik.errors.bloodGroup && (
              <p className="text-red-500 text-sm mt-1">
                {formik.errors.bloodGroup ?? "--"}
              </p>
            )}
          </div>
        </div>

        <h1 className="text-xl font-bold mb-2 md:col-span-2 text-gray-600">
          Emergency Contact
        </h1>

        <InputField
          required
          label="Name"
          name="emergencyName"
          labelPlacement="outside"
          placeholder="Full Name"
          value={formik.values.emergencyName}
          onChange={formik.handleChange}
          startContent={<UserIcon />}
          isInvalid={
            formik.touched.emergencyName && !!formik.errors.emergencyName
          }
          errorMessage={
            formik.touched.emergencyName && formik.errors.emergencyName
          }
        />

        <InputField
          required
          label="Contact No"
          name="emergencyPhone"
          labelPlacement="outside"
          placeholder="+92 300 1234567"
          value={formik.values.emergencyPhone}
          onChange={formik.handleChange}
          startContent={<PhoneIcon />}
          isInvalid={
            formik.touched.emergencyPhone && !!formik.errors.emergencyPhone
          }
          errorMessage={
            formik.touched.emergencyPhone && formik.errors.emergencyPhone
          }
        />

        <InputField
          label="Relation"
          name="emergencyRelation"
          labelPlacement="outside"
          placeholder="Relation"
          value={formik.values.emergencyRelation}
          onChange={formik.handleChange}
          startContent={<UserIcon />}
        />

        {/* Bank Details  */}
        <div className="md:col-span-2 mt-6 pt-4 border-t border-gray-200">
          <h3 className="text-xl font-bold mb-2 md:col-span-2 text-gray-600">
            Bank Details
          </h3>
        </div>
        <div className="space-y-1">
          <InputField
            label="Account Holder Name"
            name="bankDetails.accountHolderName"
            placeholder="e.g., Ali Ahmed"
            value={formik.values.bankDetails?.accountHolderName || ""}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
          />
        </div>
        <div className="space-y-1">
          <InputField
            label="Bank Name"
            name="bankDetails.bankName"
            placeholder="e.g., HBL, UBL, Meezan"
            value={formik.values.bankDetails?.bankName || ""}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
          />
        </div>
        <div className="space-y-1">
          <InputField
            label="Account Number"
            name="bankDetails.accountNumber"
            placeholder="e.g., 1234567890"
            value={formik.values.bankDetails?.accountNumber || ""}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
          />
        </div>

        <div className="flex justify-between md:col-span-2 mt-4 w-full">
          <div></div>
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
                    onSaveAndClose({
                      ...formik.values,
                      emergencyContact: {
                        name: formik.values.emergencyName,
                        phone: formik.values.emergencyPhone,
                        relation: formik.values.emergencyRelation,
                      },
                    });
                }}
              >
                Save
              </PrimaryButton>
            )}
            <PrimaryButton color="primary" type="submit">
              Next
            </PrimaryButton>
          </div>
        </div>
      </Form>
    </div>
  );
};

export default PersonalInfo;
