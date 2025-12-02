"use client";
import React, { useState } from "react";
import {
  Card,
  CardBody,
  CardHeader,
  Input,
  Switch,
  Button,
  Chip,
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  useDisclosure,
} from "@heroui/react";
import { MapPin, Plus, Trash2, Home, Building, Wifi } from "lucide-react";

const LocationTab = ({ settings, updateSettings }) => {
  const { isOpen, onOpen, onClose } = useDisclosure();
  const [newLocation, setNewLocation] = useState({
    name: "",
    latitude: "",
    longitude: "",
    radius: 100,
  });

  const addLocation = () => {
    if (!newLocation.name || !newLocation.latitude || !newLocation.longitude)
      return;

    const currentLocations =
      settings.locationPolicy?.geofencing?.allowedLocations || [];
    updateSettings("locationPolicy.geofencing.allowedLocations", [
      ...currentLocations,
      newLocation,
    ]);

    setNewLocation({
      name: "",
      latitude: "",
      longitude: "",
      radius: 100,
    });
    onClose();
  };

  const removeLocation = (index) => {
    const currentLocations =
      settings.locationPolicy?.geofencing?.allowedLocations || [];
    const updatedLocations = currentLocations.filter((_, i) => i !== index);
    updateSettings(
      "locationPolicy.geofencing.allowedLocations",
      updatedLocations
    );
  };

  return (
    <div className="space-y-6">
      {/* Geofencing */}
      <Card>
        <CardHeader className="flex items-center gap-2">
          <MapPin className="h-5 w-5 text-blue-500" />
          <h3 className="text-lg font-semibold">Geofencing</h3>
        </CardHeader>
        <CardBody className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-medium">Enable Geofencing</h4>
              <p className="text-sm text-gray-600">
                Restrict attendance to specific locations
              </p>
            </div>
            <Switch
              isSelected={settings.locationPolicy?.geofencing?.enabled || false}
              onValueChange={(value) =>
                updateSettings("locationPolicy.geofencing.enabled", value)
              }
            />
          </div>

          {settings.locationPolicy?.geofencing?.enabled && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h4 className="font-medium">Allowed Locations</h4>
                <Button
                  size="sm"
                  color="primary"
                  variant="flat"
                  startContent={<Plus className="h-4 w-4" />}
                  onPress={onOpen}
                >
                  Add Location
                </Button>
              </div>

              {settings.locationPolicy?.geofencing?.allowedLocations?.length ===
                0 && (
                <div className="text-center py-6 text-gray-500 border border-dashed border-gray-300 rounded-lg">
                  <Building className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p>No locations configured</p>
                  <p className="text-xs">Add locations to enable geofencing</p>
                </div>
              )}

              <div className="space-y-3">
                {settings.locationPolicy?.geofencing?.allowedLocations?.map(
                  (location, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-4 border border-gray-200 rounded-lg"
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <MapPin className="h-4 w-4 text-gray-500" />
                          <h4 className="font-medium">{location.name}</h4>
                          <Chip size="sm" color="primary" variant="flat">
                            {location.radius}m radius
                          </Chip>
                        </div>
                        <p className="text-sm text-gray-600 mt-1">
                          {location.latitude}, {location.longitude}
                        </p>
                      </div>

                      <Button
                        size="sm"
                        color="danger"
                        variant="light"
                        isIconOnly
                        onPress={() => removeLocation(index)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  )
                )}
              </div>
            </div>
          )}
        </CardBody>
      </Card>

      {/* Work From Home */}
      <Card>
        <CardHeader className="flex items-center gap-2">
          <Home className="h-5 w-5 text-green-500" />
          <h3 className="text-lg font-semibold">Work From Home</h3>
        </CardHeader>
        <CardBody className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-medium">Enable Work From Home</h4>
              <p className="text-sm text-gray-600">
                Allow employees to work remotely
              </p>
            </div>
            <Switch
              isSelected={
                settings.locationPolicy?.workFromHome?.enabled || false
              }
              onValueChange={(value) =>
                updateSettings("locationPolicy.workFromHome.enabled", value)
              }
            />
          </div>

          {settings.locationPolicy?.workFromHome?.enabled && (
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium">Requires Approval</h4>
                  <p className="text-sm text-gray-600">
                    WFH requests need manager approval
                  </p>
                </div>
                <Switch
                  size="sm"
                  isSelected={
                    settings.locationPolicy?.workFromHome?.requiresApproval ||
                    false
                  }
                  onValueChange={(value) =>
                    updateSettings(
                      "locationPolicy.workFromHome.requiresApproval",
                      value
                    )
                  }
                />
              </div>
            </div>
          )}
        </CardBody>
      </Card>

      {/* Location Summary */}
      <Card>
        <CardHeader>
          <h4 className="font-semibold">Location Summary</h4>
        </CardHeader>
        <CardBody>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div>
              <span className="font-medium">Geofencing:</span>
              <p className="text-gray-600">
                {settings.locationPolicy?.geofencing?.enabled ? (
                  <Chip size="sm" color="success" variant="flat">
                    Enabled
                  </Chip>
                ) : (
                  <Chip size="sm" color="default" variant="flat">
                    Disabled
                  </Chip>
                )}
              </p>
            </div>

            <div>
              <span className="font-medium">Allowed Locations:</span>
              <p className="text-gray-600">
                {settings.locationPolicy?.geofencing?.allowedLocations
                  ?.length || 0}
              </p>
            </div>

            <div>
              <span className="font-medium">Work From Home:</span>
              <p className="text-gray-600">
                {settings.locationPolicy?.workFromHome?.enabled ? (
                  <Chip size="sm" color="success" variant="flat">
                    Enabled
                  </Chip>
                ) : (
                  <Chip size="sm" color="default" variant="flat">
                    Disabled
                  </Chip>
                )}
              </p>
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Add Location Modal */}
      <Modal isOpen={isOpen} onClose={onClose}>
        <ModalContent>
          <ModalHeader>Add New Location</ModalHeader>
          <ModalBody className="space-y-4">
            <Input
              label="Location Name"
              placeholder="e.g., Main Office, Branch Office"
              value={newLocation.name}
              onChange={(e) =>
                setNewLocation((prev) => ({ ...prev, name: e.target.value }))
              }
            />

            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Latitude"
                type="number"
                step="any"
                placeholder="24.8607"
                value={newLocation.latitude}
                onChange={(e) =>
                  setNewLocation((prev) => ({
                    ...prev,
                    latitude: parseFloat(e.target.value),
                  }))
                }
              />

              <Input
                label="Longitude"
                type="number"
                step="any"
                placeholder="67.0011"
                value={newLocation.longitude}
                onChange={(e) =>
                  setNewLocation((prev) => ({
                    ...prev,
                    longitude: parseFloat(e.target.value),
                  }))
                }
              />
            </div>

            <Input
              label="Radius (meters)"
              type="number"
              min="10"
              max="1000"
              value={newLocation.radius}
              onChange={(e) =>
                setNewLocation((prev) => ({
                  ...prev,
                  radius: parseInt(e.target.value),
                }))
              }
              description="Area around the location where attendance is allowed"
            />
          </ModalBody>
          <ModalFooter>
            <Button variant="light" onPress={onClose}>
              Cancel
            </Button>
            <Button color="primary" onPress={addLocation}>
              Add Location
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  );
};

export default LocationTab;
