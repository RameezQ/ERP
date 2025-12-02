// ModalWrapper.jsx
"use client";
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Button,
} from "@heroui/react";
import ViewReport from "@/components/reports/ViewReport";
import React from "react";
export default function ReportViewModal({ isOpen, onOpenChange,Id }) {
    const [scrollBehavior, setScrollBehavior] = React.useState("inside");
  return (
    <Modal
      backdrop="opaque"
      scrollBehavior={scrollBehavior}
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      size="5xl"
      motionProps={{
        variants: {
          enter: {
            y: 0,
            opacity: 1,
            transition: { duration: 0.3, ease: "easeOut" },
          },
          exit: {
            y: -20,
            opacity: 0,
            transition: { duration: 0.2, ease: "easeIn" },
          },
        },
      }}
    >
      <ModalContent>
        {(onClose) => (
          <>
            <ModalHeader className="flex flex-col gap-1">
             View Report 
            </ModalHeader>
            <ModalBody>
              <ViewReport isHeaderShow={false} Id={Id} />
            </ModalBody>
            <ModalFooter>
              <Button color="danger" variant="light" onPress={onClose}>
                Close
              </Button>
              <Button color="primary" onPress={onClose}>
                Action
              </Button>
            </ModalFooter>
          </>
        )}
      </ModalContent>
    </Modal>
  );
}
