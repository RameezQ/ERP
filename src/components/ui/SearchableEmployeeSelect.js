"use client";
import { useState, useEffect, useMemo } from "react";
import Select from "react-select";
import { User } from "lucide-react";
import apiClient from "@/lib/api/apiClient";

const SearchableEmployeeSelect = ({
  value,
  onSelectionChange,
  placeholder = "Search and select employee...",
  isInvalid = false,
  errorMessage = "",
  className = "w-full",
  selectedEmployee: initialSelectedEmployee = null,
  displayLabel = null,
}) => {
  const [employees, setEmployees] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  // Fetch employees
  const fetchEmployees = async (searchQuery = "") => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({
        page: "1",
        pageSize: "50",
        ...(searchQuery && { search: searchQuery }),
      });

      const response = await apiClient.get(`/employees?${params.toString()}`);
      const fetchedEmployees = response.data?.employees || [];
      setEmployees(fetchedEmployees);
    } catch (error) {
      console.error("Error fetching employees:", error);
      setEmployees([]);
    } finally {
      setIsLoading(false);
    }
  };

  // Load employees on mount
  useEffect(() => {
    fetchEmployees("");
  }, []);

  // Convert employees to react-select options
  const options = useMemo(() => {
    return employees.map((emp) => ({
      value: emp._id || emp.id || emp.empNo || emp.employeeId,
      label: `${emp.firstName} ${emp.lastName || ""} (#${
        emp.empNo || emp.employeeId || "N/A"
      })`,
      employee: emp,
    }));
  }, [employees]);

  // Find current selected option
  const selectedOption = useMemo(() => {
    if (initialSelectedEmployee) {
      return {
        value: initialSelectedEmployee._id || initialSelectedEmployee.id,
        label: `${initialSelectedEmployee.firstName} ${
          initialSelectedEmployee.lastName || ""
        } (#${
          initialSelectedEmployee.empNo ||
          initialSelectedEmployee.employeeId ||
          "N/A"
        })`,
        employee: initialSelectedEmployee,
      };
    }

    if (value && options.length > 0) {
      return options.find(
        (opt) =>
          String(opt.value) === String(value) ||
          String(opt.employee.empNo) === String(value) ||
          String(opt.employee.employeeId) === String(value)
      );
    }

    return null;
  }, [value, options, initialSelectedEmployee]);

  // Handle selection change
  const handleChange = (selectedOption, actionMeta) => {
    if (selectedOption) {
      onSelectionChange(
        selectedOption.value,
        selectedOption.employee,
        employees
      );
    } else {
      onSelectionChange("", null, employees);
    }
  };

  // Handle input change (search)
  const handleInputChange = (inputValue) => {
    if (inputValue.length >= 2 || inputValue === "") {
      fetchEmployees(inputValue);
    }
  };

  // Custom option component
  const CustomOption = ({ data, ...props }) => {
    return (
      <div
        {...props.innerProps}
        ref={props.innerRef}
        className={`flex items-center gap-3 p-3 cursor-pointer hover:bg-gray-50 ${
          props.isSelected ? "bg-blue-50" : ""
        } ${props.isFocused ? "bg-gray-100" : ""}`}>
        <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
          <User className="w-4 h-4 text-blue-600" />
        </div>
        <div className="flex-1">
          <p className="font-medium text-gray-900">
            {data.employee.name || data.employee.firstName}
          </p>
          <p className="text-sm text-gray-500">
            #{data.employee.empNo || data.employee.employeeId || "N/A"} •{" "}
            {data.employee.department?.title || "No Department"}
          </p>
        </div>
      </div>
    );
  };

  // Custom styles for react-select
  const customStyles = {
    control: (provided, state) => ({
      ...provided,
      minHeight: "44px",
      border: isInvalid
        ? "2px solid #ef4444"
        : state.isFocused
        ? "2px solid #3b82f6"
        : "2px solid #e2e8f0",
      borderRadius: "12px",
      boxShadow: "none",
      "&:hover": {
        border: isInvalid ? "2px solid #ef4444" : "2px solid #3b82f6",
      },
    }),

    menu: (provided) => ({
      ...provided,
      width: "100%",
      zIndex: 9999999,
      border: "1px solid #e2e8f0",
      borderRadius: "12px",
      boxShadow:
        "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)",
    }),
    menuPortal: (provided) => ({
      ...provided,
      zIndex: 9999999,
    }),
    option: (provided) => ({
      ...provided,
      padding: 0,
      backgroundColor: "transparent",
      "&:hover": {
        backgroundColor: "transparent",
      },
    }),
    placeholder: (provided) => ({
      ...provided,
      color: "#9ca3af",
    }),
    loadingMessage: (provided) => ({
      ...provided,
      padding: "12px",
    }),
    noOptionsMessage: (provided) => ({
      ...provided,
      padding: "12px",
    }),
  };

  return (
    <div className={className} style={{ position: "relative" }}>
      <Select
        value={selectedOption}
        onChange={handleChange}
        onInputChange={handleInputChange}
        options={options}
        placeholder={placeholder}
        isLoading={isLoading}
        menuPosition="fixed"
        isSearchable
        isClearable
        menuPortalTarget={null}
        menuShouldBlockScroll={false}
        closeMenuOnSelect={true}
        closeMenuOnScroll={false}
        components={{
          Option: CustomOption,
        }}
        styles={customStyles}
        loadingMessage={() => "Searching employees..."}
        noOptionsMessage={({ inputValue }) =>
          inputValue
            ? `No employees found for "${inputValue}"`
            : "No employees available"
        }
        filterOption={() => true} // We handle filtering server-side
      />
      {isInvalid && errorMessage && (
        <p className="mt-1 text-sm text-red-600">{errorMessage}</p>
      )}
    </div>
  );
};

export default SearchableEmployeeSelect;
