// components/CompanySelectSection.jsx
"use client";
import React, { useEffect, useState } from "react";
import { Select, SelectItem, Spinner } from "@heroui/react";
import { Building2Icon } from "lucide-react";
import { toStr } from "../../lib/apiHelpers";

const CompanySelection = ({
  value,
  onChange,
  error,
  touched,
  onCompanyChange, // Callback with full company object
  companies: externalCompanies, // Optional: pass if already loaded
  loading = false,
  disabled = false,
  hideLabel = false,
}) => {
  const [localCompanies, setLocalCompanies] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  // Fetch companies only if not provided externally
  useEffect(() => {
    if (externalCompanies) {
      setLocalCompanies(externalCompanies);
      return;
    }

    const fetchCompanies = async () => {
      setIsLoading(true);
      try {
        const res = await fetch("/api/setup/companies");
        const data = await res.json();
        if (data.success) {
          setLocalCompanies(data.companies || []);
        }
      } catch (err) {
        console.error("Failed to fetch companies", err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchCompanies();
  }, [externalCompanies]);

  const companies = externalCompanies || localCompanies;
  const isLoadingFinal = loading || (!externalCompanies && isLoading);

  const handleSelectionChange = (keys) => {
    const selectedId = Array.from(keys)[0];
    const idStr = toStr(selectedId);
    onChange(idStr);

    const companyObj = companies.find((c) => toStr(c._id) === idStr) || null;
    onCompanyChange?.(companyObj);
  };

  return (
    <div className="space-y-1">
      <Select
        label={hideLabel ? undefined : "Company Name"}
        labelClass="text-gray-600"
        labelPlacement="outside"
        classNames={{
          label: "!text-gray-600",
          trigger:
            "h-[32px] rounded-lg border border-gray-300 bg-white px-3 text-gray-700 text-sm shadow-sm hover:border-blue-400 focus:ring-2 focus:ring-blue-200 transition",
          value: "text-sm font-medium text-gray-700",
          listbox: "rounded-lg shadow-lg bg-white p-1 text-sm",
          item: "px-3 py-2 text-gray-600 hover:bg-blue-50 hover:text-blue-600 rounded-md cursor-pointer transition",
        }}
        selectedKeys={value ? new Set([toStr(value)]) : new Set()}
        onSelectionChange={handleSelectionChange}
        placeholder="Select company"
        startContent={<Building2Icon />}
        isLoading={isLoadingFinal}
        isDisabled={disabled}>
        {companies.map((company) => (
          <SelectItem
            className="text-gray-600"
            key={toStr(company._id)}
            value={toStr(company._id)}>
            {company.companyName}
          </SelectItem>
        ))}
      </Select>
      {touched && error && <p className="text-red-500 text-sm">{error}</p>}
    </div>
  );
};

export default CompanySelection;
