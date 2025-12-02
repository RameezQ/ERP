"use client";
import React, { useState, useEffect, useRef } from "react";
import { Input, Card, CardBody, Spinner, Chip } from "@heroui/react";
import { Search, X, FileText } from "lucide-react";
import apiClient from "@/lib/api/apiClient";

const SearchableTemplateSelect = ({
  selected = null, // Single template object with _id
  onChange,
  placeholder = "Search templates...",
  className = "",
  status = "active", // Filter by status
  templateType = "report", // "report" or "feedback"
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [templates, setTemplates] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const dropdownRef = useRef(null);
  const inputRef = useRef(null);

  const apiPath =
    templateType === "feedback" ? "feedback-templates" : "report-templates";

  // Fetch templates from API
  const fetchTemplates = async (search = "") => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({
        limit: 50,
        search: search,
      });

      if (status) {
        params.append("status", status);
      }

      const response = await apiClient.get(`${apiPath}?${params.toString()}`);
      const data = response.data?.result || response.data?.data || [];
      setTemplates(data);
    } catch (error) {
      console.error("Error fetching templates:", error);
      setTemplates([]);
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch templates when search term changes
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      if (searchTerm || isOpen) {
        fetchTemplates(searchTerm);
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [searchTerm, isOpen]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Handle template selection
  const handleSelect = (template) => {
    onChange(template);
    setSearchTerm("");
    setIsOpen(false);
    setHighlightedIndex(0);
  };

  // Handle removing selected template
  const handleRemove = () => {
    onChange(null);
  };

  // Handle keyboard navigation
  const handleKeyDown = (e) => {
    if (!isOpen) {
      if (e.key === "Enter" || e.key === "ArrowDown") {
        setIsOpen(true);
        e.preventDefault();
      }
      return;
    }

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setHighlightedIndex((prev) =>
          prev < templates.length - 1 ? prev + 1 : prev
        );
        break;
      case "ArrowUp":
        e.preventDefault();
        setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : 0));
        break;
      case "Enter":
        e.preventDefault();
        if (templates[highlightedIndex]) {
          handleSelect(templates[highlightedIndex]);
        }
        break;
      case "Escape":
        setIsOpen(false);
        setHighlightedIndex(0);
        break;
    }
  };

  useEffect(() => {
    const highlightedElement = document.getElementById(
      `template-item-${highlightedIndex}`
    );
    if (highlightedElement) {
      highlightedElement.scrollIntoView({
        block: "nearest",
        behavior: "smooth",
      });
    }
  }, [highlightedIndex]);

  const getTemplateName = (template) => {
    return template.reportName || template.feedbackName || "Untitled";
  };

  return (
    <div ref={dropdownRef} className={`relative w-full ${className}`}>
      {/* Selected Template Display */}
      {selected && (
        <div className="mb-2">
          <Chip
            color="primary"
            variant="flat"
            onClose={handleRemove}
            className="max-w-full"
          >
            <div className="flex items-center gap-2 max-w-full">
              <FileText className="w-4 h-4 flex-shrink-0" />
              <span className="truncate">{getTemplateName(selected)}</span>
            </div>
          </Chip>
        </div>
      )}

      {/* Search Input */}
      <div className="relative">
        <Input
          ref={inputRef}
          type="text"
          placeholder={placeholder}
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          startContent={
            isLoading ? (
              <Spinner size="sm" />
            ) : (
              <Search className="w-4 h-4 text-gray-400" />
            )
          }
          endContent={
            searchTerm && (
              <button
                onClick={() => {
                  setSearchTerm("");
                  inputRef.current?.focus();
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-4 h-4" />
              </button>
            )
          }
          variant="bordered"
          classNames={{
            input: "text-sm",
            inputWrapper: "h-12",
          }}
        />
      </div>

      {/* Dropdown List */}
      {isOpen && (
        <Card
          className="absolute z-50 w-full mt-2 max-h-[300px] overflow-y-auto shadow-lg"
          style={{ maxHeight: "300px" }}
        >
          <CardBody className="p-0">
            {isLoading && templates.length === 0 ? (
              <div className="flex items-center justify-center p-4">
                <Spinner size="sm" />
                <span className="ml-2 text-sm text-gray-500">
                  Searching templates...
                </span>
              </div>
            ) : templates.length === 0 ? (
              <div className="p-4 text-center text-sm text-gray-500">
                {searchTerm
                  ? `No templates found for "${searchTerm}"`
                  : "Start typing to search templates..."}
              </div>
            ) : (
              <div className="py-1">
                {templates.map((template, index) => {
                  const isSelected = selected?._id === template._id;
                  const isHighlighted = index === highlightedIndex;

                  return (
                    <div
                      key={template._id}
                      id={`template-item-${index}`}
                      onClick={() => handleSelect(template)}
                      className={`
                        px-4 py-3 cursor-pointer transition-colors
                        ${isSelected ? "bg-primary-50" : ""}
                        ${isHighlighted ? "bg-gray-100" : "hover:bg-gray-50"}
                      `}
                    >
                      <div className="flex items-start gap-3">
                        <FileText className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="font-medium text-sm truncate">
                              {getTemplateName(template)}
                            </h4>
                            {template.category && (
                              <Chip size="sm" variant="flat" color="default">
                                {template.category}
                              </Chip>
                            )}
                            {template.status && (
                              <Chip
                                size="sm"
                                variant="flat"
                                color={
                                  template.status === "active"
                                    ? "success"
                                    : "default"
                                }
                              >
                                {template.status}
                              </Chip>
                            )}
                          </div>
                          {template.description && (
                            <p className="text-xs text-gray-500 line-clamp-2">
                              {template.description}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardBody>
        </Card>
      )}
    </div>
  );
};

export default SearchableTemplateSelect;
