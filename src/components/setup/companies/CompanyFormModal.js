"use client";

import React, { useEffect } from "react";
import { Modal, ModalContent, ModalHeader, ModalBody } from "@heroui/react";
import { Building2, X } from "lucide-react";
import RegForm from "./RegForm";

export default function CompanyFormModal({
  isOpen,
  onOpenChange,
  data,
  user,
  setCompany,
}) {
  // Enhanced logging
  useEffect(() => {
    console.group("🏢 CompanyFormModal - Props");
    console.log("isOpen:", isOpen);
    console.log("data:", data);
    console.log("user:", user);
    console.log("setCompany functions:", typeof setCompany);
    console.groupEnd();
  }, [isOpen, data, user, setCompany]);

  useEffect(() => {
    if (isOpen) {
      console.log("✅ CompanyFormModal opened");
      if (data) {
        console.log("📝 Editing company:", data.companyName || data.title);
      } else {
        console.log("➕ Creating new company");
      }
    } else {
      console.log("❌ CompanyFormModal closed");
    }
  }, [isOpen, data]);

  const handleModalClose = () => {
    console.log("🔄 Modal closing");
    onOpenChange(false);
  };

  const handleSuccess = () => {
    console.log("🎉 Company operation successful, closing modal");
    onOpenChange(false);
  };

  return (
    <Modal
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      placement="center"
      size="5xl"
      scrollBehavior="inside"
      hideCloseButton={true}
      isDismissable={true}
      isKeyboardDismissDisabled={false}
      classNames={{
        base: "bg-transparent",
        backdrop: "bg-black/50 backdrop-blur-sm",
        wrapper: "z-[9999]",
      }}
    >
      <ModalContent className="max-w-5xl max-h-[95vh] bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden">
        {(onClose) => (
          <>
            {/* Enhanced Header */}
            <ModalHeader className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-6 border-b border-blue-500 relative">
              <div className="flex items-center gap-4 pr-12">
                <div className="p-3 bg-white/20 rounded-xl">
                  <Building2 className="h-7 w-7 text-white" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold">
                    {data ? "Edit Company" : "Create New Company"}
                  </h2>
                  <p className="text-blue-100 text-sm mt-1">
                    {data
                      ? "Update company information and details"
                      : "Add a new company to your organization"}
                  </p>
                </div>
              </div>

              {/* Single Close Button */}
              <button
                onClick={() => {
                  console.log("🔴 Close button clicked");
                  handleModalClose();
                }}
                className="absolute top-6 right-6 p-2 hover:bg-white/20 rounded-lg transition-all duration-200 group"
                aria-label="Close modal"
              >
                <X className="h-5 w-5 text-white group-hover:rotate-90 transition-transform duration-200" />
              </button>
            </ModalHeader>

            {/* Enhanced Body */}
            <ModalBody className="p-0 overflow-y-auto bg-gradient-to-br from-gray-50 to-gray-100">
              <div className="p-8">
                <RegForm
                  user={user}
                  setCompany={setCompany}
                  data={data}
                  onSuccess={handleSuccess}
                  onClose={null}
                />
              </div>
            </ModalBody>
          </>
        )}
      </ModalContent>
    </Modal>
  );
}
