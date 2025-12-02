"use client";
import React, { useState } from "react";
// Force Vercel rebuild - quotes fixed
import {
  Card,
  CardBody,
  CardHeader,
  Input,
  Button,
  Chip,
  Select,
  SelectItem,
  CheckboxGroup,
  Checkbox,
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  useDisclosure,
  DatePicker,
} from "@heroui/react";
import { Calendar, Plus, Trash2, Gift, Sun } from "lucide-react";

const HolidaysTab = ({ settings, updateSettings }) => {
  const { isOpen, onOpen, onClose } = useDisclosure();
  const [newHoliday, setNewHoliday] = useState({
    name: "",
    date: "",
    isRecurring: false,
    type: "national",
  });

  const daysOfWeek = [
    { key: "monday", label: "Monday" },
    { key: "tuesday", label: "Tuesday" },
    { key: "wednesday", label: "Wednesday" },
    { key: "thursday", label: "Thursday" },
    { key: "friday", label: "Friday" },
    { key: "saturday", label: "Saturday" },
    { key: "sunday", label: "Sunday" },
  ];

  const holidayTypes = [
    { key: "national", label: "National Holiday" },
    { key: "religious", label: "Religious Holiday" },
    { key: "company", label: "Company Holiday" },
  ];

  const addHoliday = () => {
    if (!newHoliday.name || !newHoliday.date) return;

    const currentHolidays = settings.holidayPolicy?.publicHolidays || [];
    updateSettings("holidayPolicy.publicHolidays", [
      ...currentHolidays,
      newHoliday,
    ]);

    setNewHoliday({
      name: "",
      date: "",
      isRecurring: false,
      type: "national",
    });
    onClose();
  };

  const removeHoliday = (index) => {
    const currentHolidays = settings.holidayPolicy?.publicHolidays || [];
    const updatedHolidays = currentHolidays.filter((_, i) => i !== index);
    updateSettings("holidayPolicy.publicHolidays", updatedHolidays);
  };

  const getHolidayColor = (type) => {
    switch (type) {
      case "national":
        return "success";
      case "religious":
        return "secondary";
      case "company":
        return "primary";
      default:
        return "default";
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  return (
    <div className="space-y-6">
      {/* Weekends */}
      <Card>
        <CardHeader className="flex items-center gap-2">
          <Sun className="h-5 w-5 text-yellow-500" />
          <h3 className="text-lg font-semibold">Weekend Configuration</h3>
          {settings.holidayPolicy?.isAlternateWeekend && (
            <Chip color="warning" variant="flat" size="sm">
              Alternate Weekend Active
            </Chip>
          )}
        </CardHeader>
        <CardBody>
          <div>
            <label className="text-sm font-medium mb-3 block">
              Select Weekend Days
            </label>
            <CheckboxGroup
              orientation="horizontal"
              value={settings.holidayPolicy?.weekends || ["saturday", "sunday"]}
              onChange={(value) =>
                updateSettings("holidayPolicy.weekends", value)
              }
              isDisabled={settings.holidayPolicy?.isAlternateWeekend || false}
            >
              {daysOfWeek.map((day) => (
                <Checkbox key={day.key} value={day.key}>
                  {day.label}
                </Checkbox>
              ))}
            </CheckboxGroup>
            {settings.holidayPolicy?.isAlternateWeekend && (
              <p className="text-xs text-amber-600 mt-2">
                Weekend configuration is disabled when alternate weekend is
                active
              </p>
            )}
          </div>

          <div
            className={`mt-4 p-3 bg-gray-50 rounded-lg ${
              settings.holidayPolicy?.isAlternateWeekend ? "opacity-75" : ""
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Weekend Days:</span>
              <div className="flex gap-1">
                {settings.holidayPolicy?.weekends?.map((day) => (
                  <Chip key={day} size="sm" color="warning" variant="flat">
                    {day.charAt(0).toUpperCase() + day.slice(1)}
                  </Chip>
                ))}
              </div>
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Alternative Week Off Settings */}
      <Card>
        <CardHeader className="flex items-center gap-2">
          <Calendar className="h-5 w-5 text-blue-500" />
          <h3 className="text-lg font-semibold">
            Alternative Week Off Settings
          </h3>
        </CardHeader>
        <CardBody className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium">
                Enable Alternative Week Off
              </label>
              <p className="text-xs text-gray-500">
                Allow employees to have a different week off day instead of
                standard weekends
              </p>
            </div>
            <Checkbox
              isSelected={settings.holidayPolicy?.isAlternativeWeekOff || false}
              onValueChange={(value) =>
                updateSettings("holidayPolicy.isAlternativeWeekOff", value)
              }
            />
          </div>

          {settings.holidayPolicy?.isAlternativeWeekOff && (
            <div>
              <label className="text-sm font-medium mb-2 block">
                Select Alternative Week Off Date
              </label>
              <Input
                type="date"
                value={settings.holidayPolicy?.alternativeWeekOffDate || ""}
                onChange={(e) =>
                  updateSettings(
                    "holidayPolicy.alternativeWeekOffDate",
                    e.target.value
                  )
                }
                placeholder="Select date"
              />
              {settings.holidayPolicy?.alternativeWeekOffDate && (
                <p className="text-xs text-gray-500 mt-1">
                  Alternative week off:{" "}
                  {formatDate(settings.holidayPolicy.alternativeWeekOffDate)}
                </p>
              )}
            </div>
          )}

          <div className="mt-4 p-3 bg-blue-50 rounded-lg">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Alternative Week Off:</span>
              <div className="flex items-center gap-2">
                {settings.holidayPolicy?.isAlternativeWeekOff ? (
                  <Chip color="success" variant="flat" size="sm">
                    Enabled
                  </Chip>
                ) : (
                  <Chip color="default" variant="flat" size="sm">
                    Disabled
                  </Chip>
                )}
                {settings.holidayPolicy?.alternativeWeekOffDate && (
                  <Chip color="primary" variant="flat" size="sm">
                    {formatDate(settings.holidayPolicy.alternativeWeekOffDate)}
                  </Chip>
                )}
              </div>
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Public Holidays */}
      <Card>
        <CardHeader className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Gift className="h-5 w-5 text-red-500" />
            <h3 className="text-lg font-semibold">Public Holidays</h3>
          </div>
          <Button
            color="primary"
            startContent={<Plus className="h-4 w-4" />}
            onPress={onOpen}
          >
            Add Holiday
          </Button>
        </CardHeader>
        <CardBody>
          {settings.holidayPolicy?.publicHolidays?.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              <Calendar className="h-12 w-12 mx-auto mb-2 opacity-50" />
              <p>No holidays configured</p>
              <p className="text-sm">
                Click &ldquo;Add Holiday&rdquo; to create one
              </p>
            </div>
          )}

          <div className="space-y-3">
            {settings.holidayPolicy?.publicHolidays?.map((holiday, index) => (
              <div
                key={index}
                className="flex items-center justify-between p-4 border border-gray-200 rounded-lg"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <h4 className="font-medium">{holiday.name}</h4>
                    <Chip
                      size="sm"
                      color={getHolidayColor(holiday.type)}
                      variant="flat"
                    >
                      {holiday.type}
                    </Chip>
                    {holiday.isRecurring && (
                      <Chip size="sm" color="default" variant="flat">
                        Recurring
                      </Chip>
                    )}
                  </div>
                  <p className="text-sm text-gray-600 mt-1">
                    {formatDate(holiday.date)}
                  </p>
                </div>

                <Button
                  size="sm"
                  color="danger"
                  variant="light"
                  isIconOnly
                  onPress={() => removeHoliday(index)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </CardBody>
      </Card>

      {/* Holiday Summary */}
      <Card>
        <CardHeader>
          <h4 className="font-semibold">Holiday Summary</h4>
        </CardHeader>
        <CardBody>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 text-sm">
            <div>
              <span className="font-medium">Total Holidays:</span>
              <p className="text-gray-600">
                {settings.holidayPolicy?.publicHolidays?.length || 0}
              </p>
            </div>

            <div>
              <span className="font-medium">Weekend Days:</span>
              <p className="text-gray-600">
                {settings.holidayPolicy?.weekends?.length || 0} days/week
              </p>
            </div>

            <div>
              <span className="font-medium">Recurring Holidays:</span>
              <p className="text-gray-600">
                {settings.holidayPolicy?.publicHolidays?.filter(
                  (h) => h.isRecurring
                ).length || 0}
              </p>
            </div>

            <div>
              <span className="font-medium">Alternate Weekend:</span>
              <p className="text-gray-600">
                {settings.holidayPolicy?.isAlternateWeekend
                  ? "Active"
                  : "Inactive"}
              </p>
            </div>

            <div>
              <span className="font-medium">Alternative Week Off:</span>
              <p className="text-gray-600">
                {settings.holidayPolicy?.isAlternativeWeekOff
                  ? "Enabled"
                  : "Disabled"}
                {settings.holidayPolicy?.alternativeWeekOffDate && (
                  <span className="block text-xs">
                    {formatDate(settings.holidayPolicy.alternativeWeekOffDate)}
                  </span>
                )}
              </p>
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Add Holiday Modal */}
      <Modal isOpen={isOpen} onClose={onClose}>
        <ModalContent>
          <ModalHeader>Add New Holiday</ModalHeader>
          <ModalBody className="space-y-4">
            <Input
              label="Holiday Name"
              value={newHoliday.name}
              onChange={(e) =>
                setNewHoliday((prev) => ({ ...prev, name: e.target.value }))
              }
            />

            <Input
              label="Date"
              type="date"
              value={newHoliday.date}
              onChange={(e) =>
                setNewHoliday((prev) => ({ ...prev, date: e.target.value }))
              }
            />

            <Select
              label="Holiday Type"
              selectedKeys={[newHoliday.type]}
              onSelectionChange={(keys) =>
                setNewHoliday((prev) => ({
                  ...prev,
                  type: Array.from(keys)[0],
                }))
              }
            >
              {holidayTypes.map((type) => (
                <SelectItem key={type.key} value={type.key}>
                  {type.label}
                </SelectItem>
              ))}
            </Select>

            <div className="flex items-center gap-2">
              <Checkbox
                isSelected={newHoliday.isRecurring}
                onValueChange={(value) =>
                  setNewHoliday((prev) => ({ ...prev, isRecurring: value }))
                }
              >
                Recurring Holiday
              </Checkbox>
            </div>
          </ModalBody>
          <ModalFooter>
            <Button variant="light" onPress={onClose}>
              Cancel
            </Button>
            <Button color="primary" onPress={addHoliday}>
              Add Holiday
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  );
};

export default HolidaysTab;
