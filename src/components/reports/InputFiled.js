"use client";
import React from "react";

const InputField = ({
  label,
  required = false,
  type = "text",
  placeholder = "",
  name, // ✅ added
  value,
  onChange,
  onBlur,
  containerClass = "",
  inputClass = "",
  startContent,
  endContent,
  labelClass = "",
  isInvalid = false,
  errorMessage = "",
}) => {
  return (
    <div className={`flex flex-col gap-1 w-full ${containerClass}`}>
      {/* Label */}
      <label
        htmlFor={name} // ✅ associate label with input
        className={`text-sm font-medium text-[#212121] ${labelClass}`}
      >
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>

      {/* Input wrapper */}
      <div
        className={`flex items-center px-3 border rounded-lg transition bg-white w-full
          ${isInvalid ? "border-red-500" : "border-gray-300"}
          focus-within:border-blue-400 hover:border-blue-400`}
      >
        {/* Start Icon */}
        {startContent && (
          <span className="mr-2 text-gray-400 flex items-center">
            {startContent}
          </span>
        )}

        {/* Input */}
        <input
          id={name}
          name={name} 
          type={type}
          placeholder={placeholder}
          value={value ?? ""} 
          onChange={onChange}
          onBlur={onBlur}
          className={`flex-1 py-2 text-sm h-8 text-black placeholder:text-gray-400 
            border-none outline-none bg-transparent w-full ${inputClass}`}
        />

        {/* End Icon / Button */}
        {endContent && (
          <span className="ml-2 text-gray-400 flex items-center">
            {endContent}
          </span>
        )}
      </div>

      {/* Error Message */}
      {isInvalid && errorMessage && (
        <span className="text-xs text-red-500 mt-1">{errorMessage}</span>
      )}
    </div>
  );
};

export default InputField;
