// src/components/inventory/InventoryItemFormModal.js
"use client";

import React, { useState, useEffect } from "react";
import {
  useInventoryCategories,
  useInventorySuppliers,
} from "@/hooks/useInventory";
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
  Chip,
  Tabs,
  Tab,
} from "@heroui/react";

const InventoryItemFormModal = ({
  isOpen,
  onClose,
  item = null,
  onSubmit,
  company,
  userId,
}) => {
  const [formData, setFormData] = useState({
    name: "",
    itemCode: "",
    description: "",
    category: "",
    sku: "",
    barcode: "",
    unit: "pcs",
    reorderLevel: 0,
    minStockLevel: 0,
    maxStockLevel: 0,
    currentStock: 0,
    costPrice: 0,
    sellingPrice: 0,
    supplier: null,
    location: {
      warehouse: "",
      rack: "",
      bin: "",
    },
    specifications: {
      weight: "",
      brand: "",
      model: "",
      color: "",
      material: "",
    },
    tags: [],
    isActive: true,
    company: null,
    createdBy: userId,
  });

  const [tagInput, setTagInput] = useState("");
  const [loading, setLoading] = useState(false);
  const { data: categoriesData } = useInventoryCategories({ company });
  const { data: suppliersData } = useInventorySuppliers({ company });

  const categories = categoriesData?.categories || [];
  const suppliers = suppliersData?.suppliers || [];

  useEffect(() => {
    if (item) {
      setFormData({
        ...item,
        category: item.category?._id || item.category || "",
        supplier: item.supplier?._id || item.supplier || "",
        updatedBy: userId,
      });
    }
  }, [item, userId]);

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

  const handleAddTag = () => {
    if (tagInput.trim() && !formData.tags.includes(tagInput.trim())) {
      setFormData((prev) => ({
        ...prev,
        tags: [...prev.tags, tagInput.trim()],
      }));
      setTagInput("");
    }
  };

  const handleRemoveTag = (tag) => {
    setFormData((prev) => ({
      ...prev,
      tags: prev.tags.filter((t) => t !== tag),
    }));
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      await onSubmit(formData);
      onClose();
    } catch (error) {
      console.error("Error submitting form:", error);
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
              {item ? "Edit Inventory Item" : "Add New Inventory Item"}
            </ModalHeader>
            <ModalBody>
              <Tabs
                aria-label="Inventory form tabs"
                color="primary"
                variant="underlined"
              >
                <Tab key="basic" title="Basic Info">
                  <div className="space-y-4 py-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Input
                        label="Item Name"
                        placeholder="Enter item name"
                        value={formData.name}
                        onValueChange={(val) => handleChange("name", val)}
                        isRequired
                        variant="bordered"
                        labelPlacement="outside"
                      />

                      <Input
                        label="Item Code"
                        placeholder="Enter unique code"
                        value={formData.itemCode}
                        onValueChange={(val) => handleChange("itemCode", val)}
                        isRequired
                        variant="bordered"
                        labelPlacement="outside"
                      />

                      <Select
                        label="Category"
                        placeholder="Select category"
                        selectedKeys={
                          formData.category ? [formData.category] : []
                        }
                        onSelectionChange={(keys) =>
                          handleChange("category", Array.from(keys)[0])
                        }
                        isRequired
                        variant="bordered"
                        labelPlacement="outside"
                      >
                        {categories.map((cat) => (
                          <SelectItem key={cat._id} value={cat._id}>
                            {cat.name}
                          </SelectItem>
                        ))}
                      </Select>

                      <Select
                        label="Supplier"
                        placeholder="Select supplier (optional)"
                        selectedKeys={
                          formData.supplier ? [formData.supplier] : []
                        }
                        onSelectionChange={(keys) =>
                          handleChange("supplier", Array.from(keys)[0])
                        }
                        variant="bordered"
                        labelPlacement="outside"
                      >
                        {suppliers.map((sup) => (
                          <SelectItem key={sup._id} value={sup._id}>
                            {sup.name}
                          </SelectItem>
                        ))}
                      </Select>

                      <Input
                        label="SKU"
                        placeholder="Stock keeping unit"
                        value={formData.sku}
                        onValueChange={(val) => handleChange("sku", val)}
                        variant="bordered"
                        labelPlacement="outside"
                      />

                      <Input
                        label="Barcode"
                        placeholder="Barcode number"
                        value={formData.barcode}
                        onValueChange={(val) => handleChange("barcode", val)}
                        variant="bordered"
                        labelPlacement="outside"
                      />
                    </div>

                    <Textarea
                      label="Description"
                      placeholder="Describe the item"
                      value={formData.description}
                      onValueChange={(val) => handleChange("description", val)}
                      variant="bordered"
                      labelPlacement="outside"
                      minRows={3}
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

                <Tab key="stock" title="Stock & Pricing">
                  <div className="space-y-4 py-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <Select
                        label="Unit"
                        selectedKeys={[formData.unit]}
                        onSelectionChange={(keys) =>
                          handleChange("unit", Array.from(keys)[0])
                        }
                        isRequired
                        variant="bordered"
                        labelPlacement="outside"
                      >
                        <SelectItem key="pcs">Pieces</SelectItem>
                        <SelectItem key="kg">Kilogram</SelectItem>
                        <SelectItem key="g">Gram</SelectItem>
                        <SelectItem key="l">Liter</SelectItem>
                        <SelectItem key="ml">Milliliter</SelectItem>
                        <SelectItem key="m">Meter</SelectItem>
                        <SelectItem key="cm">Centimeter</SelectItem>
                        <SelectItem key="box">Box</SelectItem>
                        <SelectItem key="carton">Carton</SelectItem>
                        <SelectItem key="dozen">Dozen</SelectItem>
                        <SelectItem key="pack">Pack</SelectItem>
                        <SelectItem key="unit">Unit</SelectItem>
                      </Select>

                      <Input
                        type="number"
                        label="Current Stock"
                        value={String(formData.currentStock)}
                        onValueChange={(val) =>
                          handleChange("currentStock", parseFloat(val) || 0)
                        }
                        variant="bordered"
                        labelPlacement="outside"
                        min="0"
                      />

                      <Input
                        type="number"
                        label="Reorder Level"
                        value={String(formData.reorderLevel)}
                        onValueChange={(val) =>
                          handleChange("reorderLevel", parseFloat(val) || 0)
                        }
                        variant="bordered"
                        labelPlacement="outside"
                        min="0"
                        description="Alert when stock reaches this level"
                      />

                      <Input
                        type="number"
                        label="Min Stock Level"
                        value={String(formData.minStockLevel)}
                        onValueChange={(val) =>
                          handleChange("minStockLevel", parseFloat(val) || 0)
                        }
                        variant="bordered"
                        labelPlacement="outside"
                        min="0"
                      />

                      <Input
                        type="number"
                        label="Max Stock Level"
                        value={String(formData.maxStockLevel)}
                        onValueChange={(val) =>
                          handleChange("maxStockLevel", parseFloat(val) || 0)
                        }
                        variant="bordered"
                        labelPlacement="outside"
                        min="0"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
                      <Input
                        type="number"
                        label="Cost Price"
                        value={String(formData.costPrice)}
                        onValueChange={(val) =>
                          handleChange("costPrice", parseFloat(val) || 0)
                        }
                        variant="bordered"
                        labelPlacement="outside"
                        min="0"
                        step="0.01"
                        startContent={
                          <span className="text-sm text-default-400">$</span>
                        }
                      />

                      <Input
                        type="number"
                        label="Selling Price"
                        value={String(formData.sellingPrice)}
                        onValueChange={(val) =>
                          handleChange("sellingPrice", parseFloat(val) || 0)
                        }
                        variant="bordered"
                        labelPlacement="outside"
                        min="0"
                        step="0.01"
                        startContent={
                          <span className="text-sm text-default-400">$</span>
                        }
                      />
                    </div>
                  </div>
                </Tab>

                <Tab key="location" title="Location & Details">
                  <div className="space-y-4 py-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <Input
                        label="Warehouse"
                        placeholder="Warehouse name"
                        value={formData.location.warehouse}
                        onValueChange={(val) =>
                          handleChange("location.warehouse", val)
                        }
                        variant="bordered"
                        labelPlacement="outside"
                      />

                      <Input
                        label="Rack"
                        placeholder="Rack number"
                        value={formData.location.rack}
                        onValueChange={(val) =>
                          handleChange("location.rack", val)
                        }
                        variant="bordered"
                        labelPlacement="outside"
                      />

                      <Input
                        label="Bin"
                        placeholder="Bin number"
                        value={formData.location.bin}
                        onValueChange={(val) =>
                          handleChange("location.bin", val)
                        }
                        variant="bordered"
                        labelPlacement="outside"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Input
                        label="Brand"
                        placeholder="Brand name"
                        value={formData.specifications.brand}
                        onValueChange={(val) =>
                          handleChange("specifications.brand", val)
                        }
                        variant="bordered"
                        labelPlacement="outside"
                      />

                      <Input
                        label="Model"
                        placeholder="Model number"
                        value={formData.specifications.model}
                        onValueChange={(val) =>
                          handleChange("specifications.model", val)
                        }
                        variant="bordered"
                        labelPlacement="outside"
                      />

                      <Input
                        label="Color"
                        placeholder="Color"
                        value={formData.specifications.color}
                        onValueChange={(val) =>
                          handleChange("specifications.color", val)
                        }
                        variant="bordered"
                        labelPlacement="outside"
                      />

                      <Input
                        label="Material"
                        placeholder="Material type"
                        value={formData.specifications.material}
                        onValueChange={(val) =>
                          handleChange("specifications.material", val)
                        }
                        variant="bordered"
                        labelPlacement="outside"
                      />
                    </div>

                    <div>
                      <p className="text-sm font-medium mb-2">Tags</p>
                      <div className="flex gap-2 mb-3">
                        <Input
                          placeholder="Add tag"
                          value={tagInput}
                          onValueChange={setTagInput}
                          onKeyPress={(e) =>
                            e.key === "Enter" &&
                            (e.preventDefault(), handleAddTag())
                          }
                          variant="bordered"
                        />
                        <Button
                          type="button"
                          onClick={handleAddTag}
                          color="primary"
                          variant="flat"
                        >
                          Add
                        </Button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {formData.tags.map((tag, index) => (
                          <Chip
                            key={index}
                            onClose={() => handleRemoveTag(tag)}
                            variant="flat"
                            color="primary"
                          >
                            {tag}
                          </Chip>
                        ))}
                      </div>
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
                {item ? "Update Item" : "Create Item"}
              </Button>
            </ModalFooter>
          </>
        )}
      </ModalContent>
    </Modal>
  );
};

export default InventoryItemFormModal;
