"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Input, Card, CardBody, Chip, Select, SelectItem } from "@heroui/react";
import { Search, ChevronDown, User, Loader2, X, Building2 } from "lucide-react";
import apiClient from "@/lib/api/apiClient";

export default function SearchableEmployeeMultiSelect({
  selected = [], 
  onChange,
  placeholder = "Search and select employees...",
  isInvalid = false,
  errorMessage = "",
  className = "w-full",
  showCompanyFilter = false, 
}) {
  const [employees, setEmployees] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [selectedCompany, setSelectedCompany] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingCompanies, setIsLoadingCompanies] = useState(false);
  const inputRef = useRef(null);
  const dropdownRef = useRef(null);

  const selectedIds = useMemo(
    () =>
      new Set(
        selected.map((s) => String(s._id || s.id || s.empNo || s.employeeId))
      ),
    [selected]
  );

  // Fetch companies
  const fetchCompanies = async () => {
    setIsLoadingCompanies(true);
    try {
      const response = await apiClient.get("/setup/companies");
      const data = response.data;
      setCompanies(data?.companies || data || []);
    } catch (e) {
      console.error("Failed to fetch companies:", e);
      setCompanies([]);
    } finally {
      setIsLoadingCompanies(false);
    }
  };

  // Fetch employees with optional company filter
  const fetchEmployees = async (search = "", companyId = "") => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({ page: "1", pageSize: "50" });
      if (search) params.set("search", search);
      if (companyId) params.set("company", companyId);
      const response = await apiClient.get(`/employees?${params.toString()}`);
      setEmployees(response.data?.employees || []);
    } catch (e) {
      console.error("Failed to fetch employees:", e);
      setEmployees([]);
    } finally {
      setIsLoading(false);
    }
  };

  // Load companies on mount if filter is enabled
  useEffect(() => {
    if (showCompanyFilter) {
      fetchCompanies();
    }
  }, [showCompanyFilter]);

  // Fetch employees when search or company changes
  useEffect(() => {
    if (!isOpen) return;
    const t = setTimeout(
      () => fetchEmployees(searchQuery, selectedCompany),
      250
    );
    return () => clearTimeout(t);
  }, [searchQuery, selectedCompany, isOpen]);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const toggleSelect = (emp) => {
    const id = String(emp._id || emp.id || emp.empNo || emp.employeeId);
    const exists = selectedIds.has(id);
    if (exists) {
      onChange?.(
        selected.filter(
          (s) => String(s._id || s.id || s.empNo || s.employeeId) !== id
        )
      );
    } else {
      onChange?.([...selected, emp]);
    }
  };

  const removeSelected = (emp) => toggleSelect(emp);

  return (
    <div className={`relative ${className}`}>
      {/* Company Filter */}
      {showCompanyFilter && (
        <div className="mb-3">
          <Select
            label="Filter by Company"
            placeholder="Select a company"
            selectedKeys={selectedCompany ? [selectedCompany] : []}
            onSelectionChange={(keys) => {
              const value = Array.from(keys)[0];
              setSelectedCompany(value || "");
            }}
            variant="bordered"
            size="sm"
            startContent={<Building2 className="w-4 h-4 text-gray-400" />}
            isLoading={isLoadingCompanies}
            classNames={{
              trigger: "h-10",
            }}>
            <SelectItem key="" value="">
              All Companies
            </SelectItem>
            {companies.map((company) => {
              const id = String(company._id || company.id);
              const label =
                company.companyName ||
                company.name ||
                company.title ||
                "Unnamed Company";
              return (
                <SelectItem key={id} value={id}>
                  {label}
                </SelectItem>
              );
            })}
          </Select>
        </div>
      )}

      <div ref={dropdownRef}>
        {/* Selected employees display */}
        {selected.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-2">
            {selected.map((emp) => {
              const id = emp.empNo || emp.employeeId || emp._id || emp.id;
              return (
                <Chip
                  key={String(id)}
                  variant="bordered"
                  onClose={() => removeSelected(emp)}
                  color="primary"
                  size="sm">
                  {emp.firstName} {emp.lastName || ""}
                </Chip>
              );
            })}
          </div>
        )}

        <Input
          ref={inputRef}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onFocus={() => {
            setIsOpen(true);
            if (employees.length === 0) fetchEmployees("", selectedCompany);
          }}
          placeholder={
            selected.length > 0
              ? `${selected.length} employee${
                  selected.length > 1 ? "s" : ""
                } selected...`
              : placeholder
          }
          startContent={<Search className="w-4 h-4 text-gray-400" />}
          endContent={
            <div className="flex items-center gap-2">
              {searchQuery && (
                <X
                  className="w-4 h-4 text-gray-400 cursor-pointer"
                  onClick={() => setSearchQuery("")}
                />
              )}
              {isLoading && (
                <Loader2 className="w-4 h-4 animate-spin text-gray-400" />
              )}
              <ChevronDown
                className={`w-4 h-4 text-gray-400 transition-transform ${
                  isOpen ? "rotate-180" : ""
                }`}
              />
            </div>
          }
          variant="bordered"
          isInvalid={isInvalid}
          errorMessage={errorMessage}
          className="cursor-text"
        />

        {isOpen && (
          <Card className="absolute top-full left-0 right-0 z-50 mt-1 max-h-60 overflow-hidden">
            <CardBody className="p-0">
              <div className="max-h-60 overflow-y-auto">
                {isLoading ? (
                  <div className="flex items-center justify-center p-4">
                    <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
                    <span className="ml-2 text-gray-500">Searching...</span>
                  </div>
                ) : employees.length === 0 ? (
                  <div className="flex flex-col items-center justify-center p-4 text-gray-500">
                    <User className="w-5 h-5 mb-2" />
                    <span className="text-center">
                      {searchQuery || selectedCompany
                        ? "No employees found"
                        : "No employees available"}
                    </span>
                    {selectedCompany && (
                      <button
                        onClick={() => setSelectedCompany("")}
                        className="text-xs text-primary-600 mt-2 hover:underline">
                        Clear company filter
                      </button>
                    )}
                  </div>
                ) : (
                  <>
                    {employees.map((emp) => {
                      const id = String(
                        emp._id || emp.id || emp.empNo || emp.employeeId
                      );
                      const isSelected = selectedIds.has(id);
                      return (
                        <div
                          key={id}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleSelect(emp);
                          }}
                          className={`flex items-center gap-3 p-3 cursor-pointer border-b border-gray-100 last:border-b-0 hover:bg-gray-50 transition-colors ${
                            isSelected ? "bg-primary-50" : ""
                          }`}>
                          <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                            <User className="w-4 h-4 text-blue-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-gray-900 truncate">
                              {emp.name || emp.firstName} {emp.lastName || ""}
                            </p>
                            <p className="text-sm text-gray-500 truncate">
                              #{emp.empNo || emp.employeeId || "N/A"}
                              {emp.department?.title
                                ? ` • ${emp.department.title}`
                                : ""}
                              {emp.company?.companyName || emp.company?.name
                                ? ` • ${
                                    emp.company?.companyName ||
                                    emp.company?.name
                                  }`
                                : ""}
                            </p>
                          </div>
                          {isSelected && (
                            <span className="text-xs text-primary-600 font-medium flex-shrink-0">
                              ✓ Selected
                            </span>
                          )}
                        </div>
                      );
                    })}
                    {/* Close button */}
                    {selected.length > 0 && (
                      <div className="p-2 border-t border-gray-200 bg-gray-50">
                        <button
                          type="button"
                          onClick={() => setIsOpen(false)}
                          className="w-full px-3 py-2 text-sm text-center text-primary-600 hover:bg-primary-50 rounded transition-colors font-medium">
                          Done ({selected.length} selected)
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            </CardBody>
          </Card>
        )}
      </div>
    </div>
  );
}
