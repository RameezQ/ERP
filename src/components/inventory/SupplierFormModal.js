// src/components/inventory/SupplierFormModal.js
"use client";

import React, { useState, useEffect } from "react";
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Input,
  Textarea,
  Switch,
  Button,
  Tabs,
  Tab,
} from "@heroui/react";

const SupplierFormModal = ({
  isOpen,
  onClose,
  supplier = null,
  onSubmit,
  company,
  userId,
}) => {
  const [formData, setFormData] = useState({
    name: "",
    supplierCode: "",
    contactPerson: "",
    email: "",
    phone: "",
    website: "",
    address: {
      street: "",
      city: "",
      state: "",
      postalCode: "",
      country: "",
    },
    bankDetails: {
      bankName: "",
      accountNumber: "",
      accountTitle: "",
      swiftCode: "",
      iban: "",
    },
    paymentTerms: "",
    taxId: "",
    isActive: true,
    company: company,
    createdBy: userId,
  });

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (supplier) {
      setFormData({
        ...supplier,
        updatedBy: userId,
      });
    } else {
      setFormData({
        name: "",
        supplierCode: "",
        contactPerson: "",
        email: "",
        phone: "",
        website: "",
        address: {
          street: "",
          city: "",
          state: "",
          postalCode: "",
          country: "",
        },
        bankDetails: {
          bankName: "",
          accountNumber: "",
          accountTitle: "",
          swiftCode: "",
          iban: "",
        },
        paymentTerms: "",
        taxId: "",
        isActive: true,
        company: company,
        createdBy: userId,
      });
    }
  }, [supplier, userId, company]);

  const handleChange = (name, value) => {
    if (name.includes(".")) {
      const [parent, child] = name.split(".");
      setFormData((prev) => ({
        ...prev,
        [parent]: {
          ...prev[parent],
          [child]: value,
        },
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        [name]: value,
      }));
    }
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      await onSubmit(formData);
      onClose();
    } catch (error) {
      console.error("Error submitting supplier:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="5xl"
      scrollBehavior="inside"
      classNames={{
        base: "max-h-[90vh]",
      }}
    >
      <ModalContent>
        {(onModalClose) => (
          <>
            <ModalHeader className="flex flex-col gap-1">
              {supplier ? "Edit Supplier" : "Add New Supplier"}
            </ModalHeader>
            <ModalBody>
              <Tabs
                aria-label="Supplier form tabs"
                color="primary"
                variant="underlined"
              >
                <Tab key="basic" title="Basic Info">
                  <div className="space-y-4 py-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Input
                        label="Supplier Name"
                        placeholder="Enter supplier name"
                        value={formData.name}
                        onValueChange={(val) => handleChange("name", val)}
                        isRequired
                        variant="bordered"
                        labelPlacement="outside"
                      />

                      <Input
                        label="Supplier Code"
                        placeholder="Enter unique code"
                        value={formData.supplierCode}
                        onValueChange={(val) =>
                          handleChange("supplierCode", val)
                        }
                        isRequired
                        variant="bordered"
                        labelPlacement="outside"
                      />

                      <Input
                        label="Contact Person"
                        placeholder="Primary contact name"
                        value={formData.contactPerson}
                        onValueChange={(val) =>
                          handleChange("contactPerson", val)
                        }
                        variant="bordered"
                        labelPlacement="outside"
                      />

                      <Input
                        type="email"
                        label="Email"
                        placeholder="email@example.com"
                        value={formData.email}
                        onValueChange={(val) => handleChange("email", val)}
                        variant="bordered"
                        labelPlacement="outside"
                      />

                      <Input
                        type="tel"
                        label="Phone"
                        placeholder="+1 234 567 8900"
                        value={formData.phone}
                        onValueChange={(val) => handleChange("phone", val)}
                        variant="bordered"
                        labelPlacement="outside"
                      />

                      <Input
                        label="Website"
                        placeholder="https://example.com"
                        value={formData.website}
                        onValueChange={(val) => handleChange("website", val)}
                        variant="bordered"
                        labelPlacement="outside"
                      />
                    </div>

                    <Input
                      label="Tax ID / VAT Number"
                      placeholder="Tax identification number"
                      value={formData.taxId}
                      onValueChange={(val) => handleChange("taxId", val)}
                      variant="bordered"
                      labelPlacement="outside"
                    />

                    <Textarea
                      label="Payment Terms"
                      placeholder="e.g., Net 30, 50% advance"
                      value={formData.paymentTerms}
                      onValueChange={(val) => handleChange("paymentTerms", val)}
                      variant="bordered"
                      labelPlacement="outside"
                      minRows={2}
                    />

                    <Switch
                      isSelected={formData.isActive}
                      onValueChange={(val) => handleChange("isActive", val)}
                      color="success"
                    >
                      Active
                    </Switch>
                  </div>
                </Tab>

                <Tab key="address" title="Address">
                  <div className="space-y-4 py-4">
                    <Input
                      label="Street Address"
                      placeholder="123 Main Street"
                      value={formData.address.street}
                      onValueChange={(val) =>
                        handleChange("address.street", val)
                      }
                      variant="bordered"
                      labelPlacement="outside"
                    />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Input
                        label="City"
                        placeholder="City"
                        value={formData.address.city}
                        onValueChange={(val) =>
                          handleChange("address.city", val)
                        }
                        variant="bordered"
                        labelPlacement="outside"
                      />

                      <Input
                        label="State/Province"
                        placeholder="State or Province"
                        value={formData.address.state}
                        onValueChange={(val) =>
                          handleChange("address.state", val)
                        }
                        variant="bordered"
                        labelPlacement="outside"
                      />

                      <Input
                        label="Postal Code"
                        placeholder="Postal/ZIP Code"
                        value={formData.address.postalCode}
                        onValueChange={(val) =>
                          handleChange("address.postalCode", val)
                        }
                        variant="bordered"
                        labelPlacement="outside"
                      />

                      <Input
                        label="Country"
                        placeholder="Country"
                        value={formData.address.country}
                        onValueChange={(val) =>
                          handleChange("address.country", val)
                        }
                        variant="bordered"
                        labelPlacement="outside"
                      />
                    </div>
                  </div>
                </Tab>

                <Tab key="banking" title="Bank Details">
                  <div className="space-y-4 py-4">
                    <Input
                      label="Bank Name"
                      placeholder="Enter bank name"
                      value={formData.bankDetails.bankName}
                      onValueChange={(val) =>
                        handleChange("bankDetails.bankName", val)
                      }
                      variant="bordered"
                      labelPlacement="outside"
                    />

                    <Input
                      label="Account Title"
                      placeholder="Account holder name"
                      value={formData.bankDetails.accountTitle}
                      onValueChange={(val) =>
                        handleChange("bankDetails.accountTitle", val)
                      }
                      variant="bordered"
                      labelPlacement="outside"
                    />

                    <Input
                      label="Account Number"
                      placeholder="Account number"
                      value={formData.bankDetails.accountNumber}
                      onValueChange={(val) =>
                        handleChange("bankDetails.accountNumber", val)
                      }
                      variant="bordered"
                      labelPlacement="outside"
                    />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Input
                        label="SWIFT/BIC Code"
                        placeholder="SWIFT code"
                        value={formData.bankDetails.swiftCode}
                        onValueChange={(val) =>
                          handleChange("bankDetails.swiftCode", val)
                        }
                        variant="bordered"
                        labelPlacement="outside"
                      />

                      <Input
                        label="IBAN"
                        placeholder="International Bank Account Number"
                        value={formData.bankDetails.iban}
                        onValueChange={(val) =>
                          handleChange("bankDetails.iban", val)
                        }
                        variant="bordered"
                        labelPlacement="outside"
                      />
                    </div>
                  </div>
                </Tab>
              </Tabs>
            </ModalBody>
            <ModalFooter>
              <Button variant="light" onPress={onModalClose}>
                Cancel
              </Button>
              <Button
                color="primary"
                onPress={handleSubmit}
                isLoading={loading}
              >
                {supplier ? "Update Supplier" : "Create Supplier"}
              </Button>
            </ModalFooter>
          </>
        )}
      </ModalContent>
    </Modal>
  );
};

export default SupplierFormModal;
