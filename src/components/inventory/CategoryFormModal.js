// src/components/inventory/CategoryFormModal.js
"use client";

import React, { useState, useEffect } from "react";
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Input,
  Select,
  SelectItem,
  Textarea,
  Switch,
  Button,
} from "@heroui/react";

const CategoryFormModal = ({
  isOpen,
  onClose,
  category = null,
  onSubmit,
  company,
  userId,
  categories = [],
}) => {
  const [formData, setFormData] = useState({
    name: "",
    code: "",
    description: "",
    parentCategory: "",
    isActive: true,
    company: company,
    createdBy: userId,
  });

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (category) {
      setFormData({
        ...category,
        parentCategory:
          category.parentCategory?._id || category.parentCategory || "",
        updatedBy: userId,
      });
    } else {
      setFormData({
        name: "",
        code: "",
        description: "",
        parentCategory: "",
        isActive: true,
        company: company,
        createdBy: userId,
      });
    }
  }, [category, userId, company]);

  const handleChange = (name, value) => {
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      await onSubmit(formData);
      onClose();
    } catch (error) {
      console.error("Error submitting category:", error);
    } finally {
      setLoading(false);
    }
  };

  // Filter out current category and its children from parent selection
  const availableParents = categories.filter(
    (cat) =>
      cat._id !== category?._id && cat.parentCategory?._id !== category?._id
  );

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="2xl" scrollBehavior="inside">
      <ModalContent>
        {(onModalClose) => (
          <>
            <ModalHeader className="flex flex-col gap-1">
              {category ? "Edit Category" : "Add New Category"}
            </ModalHeader>
            <ModalBody>
              <div className="space-y-4">
                <Input
                  label="Category Name"
                  placeholder="Enter category name"
                  value={formData.name}
                  onValueChange={(val) => handleChange("name", val)}
                  isRequired
                  variant="bordered"
                  labelPlacement="outside"
                />

                <Input
                  label="Category Code"
                  placeholder="Enter unique code"
                  value={formData.code}
                  onValueChange={(val) => handleChange("code", val)}
                  isRequired
                  variant="bordered"
                  labelPlacement="outside"
                />

                <Textarea
                  label="Description"
                  placeholder="Describe the category"
                  value={formData.description}
                  onValueChange={(val) => handleChange("description", val)}
                  variant="bordered"
                  labelPlacement="outside"
                  minRows={3}
                />

                <Select
                  label="Parent Category"
                  placeholder="Select parent category (optional)"
                  selectedKeys={
                    formData.parentCategory ? [formData.parentCategory] : []
                  }
                  onSelectionChange={(keys) =>
                    handleChange("parentCategory", Array.from(keys)[0] || "")
                  }
                  variant="bordered"
                  labelPlacement="outside"
                >
                  {availableParents.map((cat) => (
                    <SelectItem key={cat._id} value={cat._id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </Select>

                <Switch
                  isSelected={formData.isActive}
                  onValueChange={(val) => handleChange("isActive", val)}
                  color="success"
                >
                  Active
                </Switch>
              </div>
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
                {category ? "Update Category" : "Create Category"}
              </Button>
            </ModalFooter>
          </>
        )}
      </ModalContent>
    </Modal>
  );
};

export default CategoryFormModal;
