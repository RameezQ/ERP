"use client";
import { useState } from "react";
import RatingInput from "./RatingInput";

// InputField component
function InputField({ label, placeholder, value, onChange, containerClass = "", ...props }) {
  return (
    <div className={`flex flex-col ${containerClass}`}>
      <label className="text-sm font-medium text-[#212121] mb-1">
        {label}
      </label>
      <input
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        className="px-3 py-2 border border-gray-300 rounded-lg 
                  outline-none focus:ring-0 focus:border-blue-300 
                  text-sm text-black placeholder:text-gray-400"
        {...props}
      />
    </div>
  );
}

//  Text Input Component
function TextInput({ placeholder = "Short answer text", disabled = false  }) {
  return (
    <input
      type="text"
      label="Short answer"
      placeholder={placeholder}
      disabled={disabled}
      className="w-full px-3 py-2 border border-gray-300 rounded-lg 
                text-sm text-gray-400 placeholder:text-gray-400 focus:border-blue-300 outline-none focus:ring-0"
    />
  );
}

//  Textarea Component
function TextareaInput({ placeholder = "Long answer text", rows = 4, disabled = false }) {
  return (
    <textarea
      placeholder={placeholder}
      disabled={disabled}
      rows={rows}
      className="w-full px-3 py-2 border border-gray-300 rounded-lg 
                text-sm text-gray-400 placeholder:text-gray-400 resize-none focus:border-blue-300 outline-none focus:ring-0"
    />
  );
}

//  Option Input Component
function OptionInput({ 
  value, 
  onChange, 
  onRemove, 
  placeholder, 
  canRemove = false, 
  icon 
}) {
  return (
    <div className="flex items-center gap-2">
      {icon}
      <input
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg 
                  outline-none focus:ring-0 focus:border-blue-300 
                  text-sm text-black placeholder:text-gray-400"
      />
      {canRemove && (
        <button
          onClick={onRemove}
          className="text-red-500 hover:text-red-700 text-sm px-2"
        >
          ×
        </button>
      )}
    </div>
  );
}

//  Options Container Component
function OptionsContainer({ 
  title, 
  options, 
  onOptionsChange, 
  iconType = "radio",
  previewElement = null 
}) {
  const addOption = () => {
    onOptionsChange([...options, ""]);
  };

  const updateOption = (index, value) => {
    const newOptions = [...options];
    newOptions[index] = value;
    onOptionsChange(newOptions);
  };

  const removeOption = (index) => {
    if (options.length > 1) {
      const newOptions = options.filter((_, i) => i !== index);
      onOptionsChange(newOptions);
    }
  };

  const getIcon = (index) => {
    switch (iconType) {
      case "radio":
        return <input type="radio"  className="w-4 h-4 accent-blue-600" />;
      case "checkbox":
        return <input type="checkbox"  className="w-4 h-4 accent-blue-600" />;
      case "number":
        return <span className="text-sm text-gray-500">{index + 1}.</span>;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-2">
      {title && <label className="text-sm font-medium text-[#212121]">{title}</label>}
      {previewElement}
      {options.map((option, index) => (
        <OptionInput
          key={index}
          value={option}
          onChange={(e) => updateOption(index, e.target.value)}
          onRemove={() => removeOption(index)}
          placeholder={`Option ${index + 1}`}
          canRemove={options.length > 1}
          icon={getIcon(index)}
        />
      ))}
      <button
        onClick={addOption}
        className="text-blue-500 hover:text-blue-700 text-sm font-medium"
      >
        + Add option
      </button>
    </div>
  );
}

// Multiple Choice Component
function MultipleChoiceInput({ options, onOptionsChange }) {
  return (
    <OptionsContainer
      title="Options"
      options={options}
      onOptionsChange={onOptionsChange}
      iconType="radio"
    />
  );
}

// Checkbox Component
function CheckboxInput({ options, onOptionsChange }) {
  return (
    <OptionsContainer
      title="Options"
      options={options}
      onOptionsChange={onOptionsChange}
      iconType="checkbox"
    />
  );
}

// Dropdown Component
function DropdownInput({ options, onOptionsChange }) {
  const previewDropdown = (
    <select disabled className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-400 mb-2">
      <option>Choose...</option>
    </select>
  );

  return (
    <OptionsContainer
      title="Dropdown Options"
      options={options}
      onOptionsChange={onOptionsChange}
      iconType="number"
      previewElement={previewDropdown}
    />
  );
}

// Rating Component


// Question Type Renderer Component
function QuestionTypeRenderer({ type, options, onOptionsChange, ratingValue, onRatingChange, ratingMax, onRatingMaxChange }) {
  const questionTypes = {
    text: () => <TextInput />,
    number: () => <TextareaInput />,
    mcq: () => <MultipleChoiceInput options={options} onOptionsChange={onOptionsChange} />,
    checkbox: () => <CheckboxInput options={options} onOptionsChange={onOptionsChange} />,
    dropdown: () => <DropdownInput options={options} onOptionsChange={onOptionsChange} />,
    rating: () => (
      <RatingInput
        value={ratingValue}
        max={ratingMax}
        onChange={onRatingChange}
        onMaxChange={onRatingMaxChange}
      />
    )
  };

  const renderComponent = questionTypes[type];
  return renderComponent ? renderComponent() : null;
}

// Main QuestionForm Component
export default function QuestionForm({ value, onChange }) {
  const [questionText, setQuestionText] = useState("");
  const [isRequired, setIsRequired] = useState(false);
  const [type, setType] = useState("text");
  const [surveyName, setSurveyName] = useState("");
  const [options, setOptions] = useState(["Option 1"]);
  const [ratingValue, setRatingValue] = useState(0);
  const [ratingMax, setRatingMax] = useState(5);

  const emitChange = (overrides = {}) => {
    const payload = {
      question: surveyName,
      type,
      isRequired,
      options,
      rating: { value: ratingValue, max: ratingMax },
      ...overrides,
    };
    onChange && onChange(payload);
  };

  const handleTypeChange = (newType) => {
    setType(newType);
    if (newType === "mcq" || newType === "checkbox" || newType === "dropdown") {
      const nextOptions = ["Option 1"];
      setOptions(nextOptions);
      emitChange({ type: newType, options: nextOptions });
    } else if (newType === "rating") {
      setRatingMax(5);
      setRatingValue(0);
      emitChange({ type: newType, rating: { value: 0, max: 5 } });
    } else {
      emitChange({ type: newType });
    }
  };

  return (
    <div className="space-y-4 p-2">
      {/* Question Text Input */}
      <div className="flex items-center justify-between">
        <InputField
          label="Question"
          placeholder="Enter Question"
          value={surveyName}
          onChange={(e) => {
            setSurveyName(e.target.value);
            emitChange({ question: e.target.value });
          }}
          containerClass="w-[400px]"
        />
        {/* Dropdown */}
        <div className="flex flex-col w-[200px]">
          <label className="text-sm font-medium text-[#212121]">
            Select Multiple
          </label>
          <select
            value={type}
            onChange={(e) => handleTypeChange(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg 
                    outline-none focus:ring-0 focus:border-blue-300 
                    text-sm text-black placeholder:text-gray-400"
          >
            <option value="text">Short answer</option>
            <option value="number">Paragragh</option>
            <option value="mcq">Multiple Choice</option>
            <option value="checkbox">Checkbox</option>
            <option value="dropdown">Dropdown</option>
            <option value="rating">Rating</option>
          </select>
        </div>
      </div>

      {/* Dynamic Input Based on Type */}
      <QuestionTypeRenderer 
        type={type} 
        options={options} 
        onOptionsChange={(next) => { setOptions(next); emitChange({ options: next }); }} 
        ratingValue={ratingValue}
        onRatingChange={(val) => { setRatingValue(val); emitChange({ rating: { value: val, max: ratingMax } }); }}
        ratingMax={ratingMax}
        onRatingMaxChange={(max) => { setRatingMax(max); emitChange({ rating: { value: ratingValue, max } }); }}
      />

      {/* Checkbox */}
      <div className="flex items-center gap-2">
        <input
          id="required"
          type="checkbox"
          checked={isRequired}
          onChange={(e) => { setIsRequired(e.target.checked); emitChange({ isRequired: e.target.checked }); }}
          className="accent-blue-600"
        />
        <label htmlFor="required" className="text-sm accent-blue-600">
          Required
        </label>
      </div>
    </div>
  );
}