"use client";
import React, { useEffect, useMemo, useState } from "react";
import { Input, Form, Select, SelectItem, Spinner } from "@heroui/react";
import { useFormik } from "formik";
import {
  Building2Icon,
  BriefcaseIcon,
  CalendarIcon,
  BadgeIcon,
  LayoutGridIcon,
  LockIcon,
  Wallet,
} from "lucide-react";
import PrimaryButton from "@/components/ui/PrimaryButton";
import { shiftTypes } from "@/utils/Enums";
import InputField from "@/components/reports/InputFiled";
import apiClient from "@/lib/api/client";
import { toast } from "sonner";
import SearchableEmployeeSelect from "@/components/ui/SearchableEmployeeSelect";
import { SecButton } from "@/components/ui";
import CompanySelection from "../../ui/CompanySelection";

const EmployeeInfo = ({
  title,
  goNext,
  goBack,
  editingId,
  setFormData,
  formData,
  setCompanies,
  setDepartments,
  setDesignations,
  onSaveAndClose,
  isLoading = false,
  isEmployeeIdShow = true,
  employees,
}) => {
  const [companies, setCompaniesLocal] = useState([]);
  const [departments, setDepartmentsLocal] = useState([]);
  const [designations, setDesignationsLocal] = useState([]);
  const [allowances, setAllowances] = useState([]);
  const [deductions, setDeductions] = useState([]);
  const [loadingPayrollLists, setLoadingPayrollLists] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState("");
  const [loadingUniqueId, setLoadingUniqueId] = useState(false);
  // Normalize helper
  const toStr = (v) => (v === undefined || v === null ? "" : String(v));
  console.log(employees, "employees");
  // Memoize initial values to ensure they update when formData changes
  const initialValues = useMemo(
    () => ({
      EmployedTo: formData?.company?._id
        ? toStr(formData.company._id)
        : toStr(formData?.EmployedTo || ""),
      department: formData?.department?._id
        ? toStr(formData.department._id)
        : toStr(formData?.department || ""),
      designation: formData?.designation?._id
        ? toStr(formData.designation._id)
        : toStr(formData?.designation || ""),
      employeeId: formData?.employeeId || "",
      attendanceId: formData?.attendanceId || "",
      joiningDate: formData?.joiningDate
        ? formData.joiningDate.slice(0, 10)
        : "",
      grossSalary: formData?.grossSalary || "",
      shiftType: formData?.shiftType || "",
      assignedAllowances: (formData?.assignedAllowances || []).map((x) =>
        typeof x === "string" ? x : x?._id ? toStr(x._id) : toStr(x)
      ),
      assignedDeductions: (formData?.assignedDeductions || []).map((x) =>
        typeof x === "string" ? x : x?._id ? toStr(x._id) : toStr(x)
      ),
      reportsTo: (formData.reportsTo || []).map((x) =>
        typeof x === "string" ? x : x?._id ? toStr(x._id) : toStr(x)
      ),
    }),
    [formData]
  );

  useEffect(() => {
    const fetchDropdownData = async () => {
      try {
        const [companiesRes, departmentsRes, designationsRes] =
          await Promise.all([
            fetch("/api/setup/companies"),
            fetch("/api/setup/departments"),
            fetch("/api/setup/designations"),
          ]);

        const [companiesData, departmentsData, designationsData] =
          await Promise.all([
            companiesRes.json(),
            departmentsRes.json(),
            designationsRes.json(),
          ]);
        if (companiesData.success) {
          setCompaniesLocal(companiesData.companies || []);
          if (setCompanies) setCompanies(companiesData.companies || []);
        }
        if (departmentsData.success) {
          setDepartmentsLocal(departmentsData.departments || []);
          if (setDepartments) setDepartments(departmentsData.departments || []);
        }
        if (designationsData.success) {
          setDesignationsLocal(designationsData.designations || []);
          if (setDesignations)
            setDesignations(designationsData.designations || []);
        }
      } catch (err) {
        console.error("Failed to fetch dropdown data", err);
      }
    };

    fetchDropdownData();
  }, [setCompanies, setDepartments, setDesignations]);

  const formik = useFormik({
    initialValues,
    enableReinitialize: true,
    validate: (values) => {
      const errors = {};
      if (!values.EmployedTo) errors.EmployedTo = "Company is required";
      if (!values.department) errors.department = "Department is required";
      if (!values.designation) errors.designation = "Designation is required";
      if (!values.joiningDate) errors.joiningDate = "Joining date is required";
      if (!values.grossSalary) errors.grossSalary = "Gross salary is required";
      if (!values.shiftType) errors.shiftType = "Shift type is required";
      return errors;
    },
    onSubmit: (values) => {
      // Attach full company object so UI that reads formData.company works
      const companyObj =
        companies.find((c) => toStr(c._id) === toStr(values.EmployedTo)) ||
        formData?.company ||
        null;

      setFormData &&
        setFormData((prev) => ({ ...prev, ...values, company: companyObj }));

      goNext?.(values);
    },
  });

  // Update formik values when formData changes
  useEffect(() => {
    if (formData) {
      formik.setValues(initialValues, false);
      setSelectedCompany(initialValues.EmployedTo || "");
    }
  }, [formData, initialValues]);

  // Fetch allowances/deductions whenever the selected company changes
  useEffect(() => {
    const companyId = selectedCompany;
    if (!companyId) {
      setAllowances([]);
      setDeductions([]);
      return;
    }
    let isCancelled = false;
    (async () => {
      try {
        setLoadingPayrollLists(true);
        const [aRes, dRes] = await Promise.all([
          fetch(`/api/payroll/allowances?companyId=${companyId}`),
          fetch(`/api/payroll/deductions?companyId=${companyId}`),
        ]);
        const [aData, dData] = await Promise.all([aRes.json(), dRes.json()]);
        if (!isCancelled) {
          setAllowances(
            Array.isArray(aData?.allowances) ? aData.allowances : []
          );
          setDeductions(
            Array.isArray(dData?.deductions) ? dData.deductions : []
          );
        }
      } catch (e) {
        console.error("Failed to load allowances/deductions", e);
        if (!isCancelled) {
          setAllowances([]);
          setDeductions([]);
        }
      } finally {
        if (!isCancelled) setLoadingPayrollLists(false);
      }
    })();
    return () => {
      isCancelled = true;
    };
  }, [selectedCompany]);

  const handleValidateUniqueId = async (attendanceId) => {
    const id = attendanceId || formik.values.attendanceId;
    setLoadingUniqueId(true);
    if (!id) {
      setLoadingUniqueId(false);
      return;
    }

    try {
      const res = await apiClient.get(
        `employee/validate?id=${encodeURIComponent(id)}`
      );

      if (!res.data.result) {
        formik.setFieldError(
          "attendanceId",
          res.data.message || "Invalid attendance ID"
        );
        toast.error(res.data.message || "Invalid attendance ID");
      }
    } catch (error) {
      console.error("Failed to validate attendance ID", error);
      toast.error("Error validating attendance ID");
    } finally {
      setLoadingUniqueId(false);
    }
  };

  return (
    <Form
      className="grid grid-cols-1 md:grid-cols-2 gap-4"
      onSubmit={formik.handleSubmit}
    >
      {/* Company Select */}
      <CompanySelection
        value={formik.values.EmployedTo}
        onChange={(companyId) => {
          formik.setFieldValue("EmployedTo", companyId);
          setSelectedCompany(companyId);
        }}
        error={formik.errors.EmployedTo}
        touched={formik.touched.EmployedTo}
        onCompanyChange={(companyObj) => {
          if (setFormData) {
            setFormData((prev) => ({
              ...prev,
              EmployedTo: companyObj?._id || "",
              company: companyObj,
            }));
          }
        }}
        companies={companies} // Pass already-loaded companies
        loading={false}
      />

      {/* Department Select */}
      <div className="space-y-1">
        <Select
          label="Department"
          labelPlacement="outside"
          classNames={{
            label: "!text-gray-600",
            trigger:
              "h-[32px] rounded-lg border border-gray-300 bg-white px-3 text-gray-700 text-sm shadow-sm hover:border-blue-400 focus:ring-2 focus:ring-blue-200 transition",
            value: "text-sm font-medium text-gray-700",
            listbox: "rounded-lg shadow-lg bg-white p-1 text-sm",
            item: "px-3 py-2 text-gray-600 hover:bg-blue-50 hover:text-blue-600 rounded-md cursor-pointer transition",
          }}
          selectedKeys={
            formik.values.department
              ? new Set([toStr(formik.values.department)])
              : new Set()
          }
          onSelectionChange={(keys) => {
            const selected = Array.from(keys)[0];
            const selectedId = toStr(selected);
            formik.setFieldTouched("department", true);
            formik.setFieldValue("department", selectedId);
          }}
          placeholder="Select department"
          startContent={<LayoutGridIcon />}
        >
          {departments.map((dept) => (
            <SelectItem
              className="text-gray-600"
              key={toStr(dept._id)}
              value={toStr(dept._id)}
            >
              {dept.title}
            </SelectItem>
          ))}
        </Select>
        {formik.touched.department && formik.errors.department && (
          <p className="text-red-500 text-sm">{formik.errors.department}</p>
        )}
      </div>

      {/* Designation Select */}
      <div className="space-y-1">
        <Select
          label="Designation"
          labelPlacement="outside"
          classNames={{
            label: "!text-gray-600",
            trigger:
              "h-[32px] rounded-lg border border-gray-300 bg-white px-3 text-gray-700 text-sm shadow-sm hover:border-blue-400 focus:ring-2 focus:ring-blue-200 transition",
            value: "text-sm font-medium text-gray-700",
            listbox: "rounded-lg shadow-lg bg-white p-1 text-sm",
            item: "px-3 py-2 text-gray-600 hover:bg-blue-50 hover:text-blue-600 rounded-md cursor-pointer transition",
          }}
          selectedKeys={
            formik.values.designation
              ? new Set([toStr(formik.values.designation)])
              : new Set()
          }
          onSelectionChange={(keys) => {
            const selected = Array.from(keys)[0];
            const selectedId = toStr(selected);
            formik.setFieldTouched("designation", true);
            formik.setFieldValue("designation", selectedId);
          }}
          placeholder="Select designation"
          startContent={<BriefcaseIcon />}
        >
          {designations.map((desig) => (
            <SelectItem
              className="text-gray-600"
              key={toStr(desig._id)}
              value={toStr(desig._id)}
            >
              {desig.title}
            </SelectItem>
          ))}
        </Select>
        {formik.touched.designation && formik.errors.designation && (
          <p className="text-red-500 text-sm">{formik.errors.designation}</p>
        )}
      </div>

      {/* Employee ID */}
      {/* {isEmployeeIdShow && ( */}
      <div className="space-y-1">
        <InputField
          label="Employee ID"
          labelClass="!text-gray-600"
          labelPlacement="outside"
          inputClass="!h-10 !w-full"
          containerClass="w-full"
          name="employeeId"
          placeholder="e.g., EMP001"
          value={formik.values.employeeId}
          onChange={formik.handleChange}
          onBlur={formik.handleBlur}
          startContent={<BadgeIcon className="" />}
        />
        {formik.errors.employeeId && (
          <p className="text-red-500 text-sm">{formik.errors.employeeId}</p>
        )}
      </div>
      {/* )} */}
      <div className="space-y-1">
        <InputField
          label="Attendance ID (optional)"
          labelClass="!text-gray-600"
          labelPlacement="outside"
          name="attendanceId"
          placeholder="e.g., 00"
          value={formik.values.attendanceId}
          onChange={formik.handleChange}
          onBlur={(e) => {
            formik.handleBlur(e);
            if (formData?.attendanceId !== e.target.value) {
              handleValidateUniqueId(e.target.value);
            }
          }}
          startContent={<BadgeIcon className="" />}
        />
        {loadingUniqueId && (
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <Spinner size="sm" /> Checking ID...
          </div>
        )}
        {formik.errors.attendanceId && (
          <p className="text-red-500 text-sm">{formik.errors.attendanceId}</p>
        )}
      </div>
      {/* Joining Date */}
      <div className="space-y-1">
        <InputField
          label="Date of Joining"
          labelClass="!text-gray-600"
          labelPlacement="outside"
          type="date"
          name="joiningDate"
          value={formik.values.joiningDate}
          onChange={formik.handleChange}
          onBlur={formik.handleBlur}
          startContent={<CalendarIcon />}
        />
        {formik.touched.joiningDate && formik.errors.joiningDate && (
          <p className="text-red-500 text-sm">{formik.errors.joiningDate}</p>
        )}
      </div>

      {/* Gross Salary */}
      <div className="space-y-1">
        <InputField
          label="Gross Salary"
          labelClass="!text-gray-600"
          labelPlacement="outside"
          name="grossSalary"
          placeholder="e.g., 150000"
          type="number"
          value={formik.values.grossSalary}
          onChange={formik.handleChange}
          onBlur={formik.handleBlur}
          startContent={<Wallet />}
        />
        {formik.touched.grossSalary && formik.errors.grossSalary && (
          <p className="text-red-500 text-sm">{formik.errors.grossSalary}</p>
        )}
      </div>

      {/* Allowances (multi-select) */}
      <div className="space-y-1">
        <Select
          label="Assigned Allowances"
          labelPlacement="outside"
          selectionMode="multiple"
          classNames={{
            label: "!text-gray-600",
            trigger:
              "h-[32px] rounded-lg border border-gray-300 bg-white px-3 text-gray-700 text-sm shadow-sm hover:border-blue-400 focus:ring-2 focus:ring-blue-200 transition",
            value: "text-sm font-medium text-gray-700",
            listbox: "rounded-lg shadow-lg bg-white p-1 text-sm",
            item: "px-3 py-2 text-gray-600 hover:bg-blue-50 hover:text-blue-600 rounded-md cursor-pointer transition",
          }}
          selectedKeys={
            new Set((formik.values.assignedAllowances || []).map(toStr))
          }
          onSelectionChange={(keys) => {
            formik.setFieldValue(
              "assignedAllowances",
              Array.from(keys).map(toStr)
            );
          }}
          placeholder="Select allowances"
          startContent={<Wallet />}
        >
          {allowances.map((a) => (
            <SelectItem
              className="text-gray-600"
              key={toStr(a._id)}
              value={toStr(a._id)}
            >
              {a.name}
            </SelectItem>
          ))}
        </Select>
        {loadingPayrollLists && (
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <Spinner size="sm" /> Loading allowances...
          </div>
        )}
      </div>

      {/* Deductions (multi-select) */}
      <div className="space-y-1">
        <Select
          label="Assigned Deductions"
          labelPlacement="outside"
          selectionMode="multiple"
          classNames={{
            label: "!text-gray-600",
            trigger:
              "h-[32px] rounded-lg border border-gray-300 bg-white px-3 text-gray-700 text-sm shadow-sm hover:border-blue-400 focus:ring-2 focus:ring-blue-200 transition",
            value: "text-sm font-medium text-gray-700",
            listbox: "rounded-lg shadow-lg bg-white p-1 text-sm",
            item: "px-3 py-2 text-gray-600 hover:bg-blue-50 hover:text-blue-600 rounded-md cursor-pointer transition",
          }}
          selectedKeys={
            new Set((formik.values.assignedDeductions || []).map(toStr))
          }
          onSelectionChange={(keys) => {
            const selected = Array.from(keys).map(toStr);
            formik.setFieldValue("assignedDeductions", selected);
          }}
          placeholder="Select deductions"
          startContent={<LockIcon />}
        >
          {deductions.map((d) => (
            <SelectItem
              className="text-gray-600"
              key={toStr(d._id)}
              value={toStr(d._id)}
            >
              {d.name}
            </SelectItem>
          ))}
        </Select>
        {loadingPayrollLists && (
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <Spinner size="sm" /> Loading deductions...
          </div>
        )}
      </div>

      {/* Shift Select */}
      <div className="space-y-1">
        <Select
          label="Shift"
          labelPlacement="outside"
          classNames={{
            label: "!text-gray-600",
            trigger:
              "h-[32px] rounded-lg border border-gray-300 bg-white px-3 text-gray-700 text-sm shadow-sm hover:border-blue-400 focus:ring-2 focus:ring-blue-200 transition",
            value: "text-sm font-medium text-gray-700",
            listbox: "rounded-lg shadow-lg bg-white p-1 text-sm",
            item: "px-3 py-2 text-gray-600 hover:bg-blue-50 hover:text-blue-600 rounded-md cursor-pointer transition",
          }}
          selectedKeys={
            formik.values.shiftType
              ? new Set([toStr(formik.values.shiftType)])
              : new Set()
          }
          onSelectionChange={(keys) => {
            const selected = Array.from(keys)[0];
            const selectedId = toStr(selected);
            formik.setFieldTouched("shiftType", true);
            formik.setFieldValue("shiftType", selectedId);
          }}
          placeholder="Select shift"
          startContent={<BriefcaseIcon />}
        >
          {shiftTypes.map((shift) => (
            <SelectItem
              className="text-gray-500"
              key={shift.key}
              value={shift.key}
            >
              {shift.label}
            </SelectItem>
          ))}
        </Select>
        {formik.touched.shiftType && formik.errors.shiftType && (
          <p className="text-red-500 text-sm">{formik.errors.shiftType}</p>
        )}
      </div>

      {/* Reporting To  */}
      <div className="space-y-1">
        <label className="!text-gray-600 text-sm font-medium">
          Reporting To
        </label>
        <SearchableEmployeeSelect
          value={formik.values.reportsTo || ""}
          selectedEmployee={
            employees?.find((e) => e._id === formik.values.reportsTo) || null
          }
          onSelectionChange={(empNo, employee) => {
            formik.setFieldValue("reportsTo", employee?._id || "");
          }}
          placeholder="Search and select supervisor..."
          className="w-full"
        />
      </div>

      {/* Submit / Save Buttons */}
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
                    Object.fromEntries(Object.keys(errs).map((k) => [k, true]))
                  );
                  return;
                }
                const companyObj =
                  companies.find(
                    (c) => toStr(c._id) === toStr(formik.values.EmployedTo)
                  ) ||
                  formData?.company ||
                  null;
                const patch = { ...formik.values, company: companyObj };
                onSaveAndClose && onSaveAndClose(patch);
              }}
            >
              Save
            </PrimaryButton>
          )}
          <PrimaryButton color="primary" type="submit" disabled={isLoading}>
            Next
          </PrimaryButton>
        </div>
      </div>
    </Form>
  );
};

export default EmployeeInfo;
