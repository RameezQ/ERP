import { getInitials } from "@/lib/utils";
import Image from "next/image";
import React, { useState } from "react";
import { Tooltip, Modal, ModalContent, ModalBody } from "@heroui/react";

const AvatarComponent = ({ data }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return data ? (
    <>
      <Tooltip content={data?.firstName || "User"}>
        <div
          size="sm"
          name={data?.firstName}
          className="ring-2 h-8 w-8 flex items-center justify-center rounded-full ring-white bg-gradient-to-r from-blue-500 to-purple-500 text-white cursor-pointer"
        >
          <span className="text-sm">
            {data?.avatar?.url ? (
              <Image
                src={data?.avatar?.url}
                alt={data?.firstName}
                width={32}
                height={32}
                className="rounded-full h-8 w-8 object-cover cursor-pointer"
                onClick={() => setIsModalOpen(true)}
              />
            ) : (
              getInitials(data?.firstName)
            )}
          </span>
        </div>
      </Tooltip>

      <Modal
        isOpen={isModalOpen}
        onOpenChange={setIsModalOpen}
        size="xl"
        className="bg-black"
        hideCloseButton
      >
        <ModalContent>
          <ModalBody className="p-0 flex items-center justify-center">
            <img
              src={data?.avatar?.url}
              alt={data?.firstName}
              className="max-w-full max-h-full object-contain cursor-pointer"
              onClick={() => setIsModalOpen(false)}
            />
          </ModalBody>
        </ModalContent>
      </Modal>
    </>
  ) : null;
};

export default AvatarComponent;
