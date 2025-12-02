"use client";
import React, { useState } from "react";
import { Tooltip, useDisclosure } from "@heroui/react";
import { ListLayout } from "@/components/layouts";
import { AccountsMetaData } from "@/utils/metaData";
import IconButton from "@/components/ui/IconButton";
import { Plus } from "lucide-react";
import ChartOfAccountsTree from "@/components/accounts/ChartOfAccountsTree";
import { useAuth } from "@/lib/useAuth";
import { useRouter } from "next/navigation";
import AddAccountDrawer from "@/components/accounts/AddAccountDrawer";

const Page = () => {
  const { permissions } = useAuth();
  const router = useRouter();
  const canAdd = permissions?.hasPermission?.("accountancy.create");
  const [querry, setquerry] = useState(0);
  const { isOpen, onOpen, onOpenChange } = useDisclosure();

  const handleRefresh = () => {
    setquerry((prev) => prev + 1);
  };

  const handleAddSuccess = () => {
    handleRefresh();
    onOpenChange(false);
  };

  return (
    <ListLayout
      metaData={AccountsMetaData}
      showBack={true}
      showHome={true}
      handleRefresh={handleRefresh}
      actions={
        <div className="flex gap-3">
          {canAdd && (
            <Tooltip
              content="Create New chart of account"
              className="text-gray-700 text-xs"
              showArrow={true}
              closeDelay={100}
            >
              <IconButton onPress={onOpen} color="primary">
                <Plus size={16} />
              </IconButton>
            </Tooltip>
          )}
        </div>
      }
    >
      <ChartOfAccountsTree refreshTrigger={querry} />

      <AddAccountDrawer
        isOpen={isOpen}
        onOpenChange={onOpenChange}
        onSuccess={handleAddSuccess}
      />
    </ListLayout>
  );
};

export default Page;
