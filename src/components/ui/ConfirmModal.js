"use client";
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Button,
} from "@heroui/react";
import { ExclamationTriangleIcon } from "@heroicons/react/24/outline";

export default function ConfirmModal({
  isOpen,
  onOpenChange,
  onConfirm,
  title = "Confirm Action",
  message = "Are you sure you want to proceed?",
  confirmText = "Confirm",
  cancelText = "Cancel",
  confirmColor = "danger",
  icon = null,
}) {
  const handleConfirm = () => {
    onConfirm();
    onOpenChange(false);
  };

  const defaultIcon = (
    <ExclamationTriangleIcon className="w-12 h-12 text-amber-500 mx-auto mb-4" />
  );

  return (
    <Modal
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      placement="center"
      // backdrop="blur"
    >
      <ModalContent>
        <ModalHeader className="flex flex-col gap-1 text-center">
          {icon || defaultIcon}
          <h2 className="text-xl font-semibold text-gray-900">{title}</h2>
        </ModalHeader>

        <ModalBody className="text-center">
          <p className="text-gray-600 text-base leading-relaxed">{message}</p>
        </ModalBody>

        <ModalFooter className="justify-center gap-3">
          <Button
            variant="bordered"
            onPress={() => onOpenChange(false)}
            className="min-w-[100px]"
          >
            {cancelText}
          </Button>
          <Button
            color={confirmColor}
            onPress={handleConfirm}
            className="min-w-[100px]"
          >
            {confirmText}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
