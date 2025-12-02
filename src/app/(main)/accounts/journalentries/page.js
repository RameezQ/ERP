"use client";
import React, { useState } from "react";
import { ListLayout } from "@/components/layouts";
import { JournalEntriesMetaData } from "@/utils/metaData";
import { Tooltip } from "@heroui/react";
import IconButton from "@/components/ui/IconButton";
import { Plus, Search } from "lucide-react";
import { useAuth } from "@/lib/useAuth";
import { useRouter } from "next/navigation";
import JournalEntriesTable from "@/components/accounts/JournalEntriesTable";
import InputField from "@/components/reports/InputFiled";

const Page = () => {
  const { permissions } = useAuth();
  const router = useRouter();
  const canAdd = permissions?.hasPermission?.("accountancy.create");
  const [querry, setquerry] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");

  const handleRefresh = () => {
    setquerry((prev) => prev + 1);
  };

  return (
    <ListLayout
      metaData={JournalEntriesMetaData}
      showBack={true}
      showHome={true}
      handleRefresh={handleRefresh}
      actions={
        <div className="flex items-center gap-3">
          <InputField
            size="sm"
            placeholder="Search by name or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            startContent={<Search size={18} className="text-gray-400 " />}
          />
          {canAdd && (
            <Tooltip
              content="Create New Journal Entry"
              className="text-gray-700 text-xs"
              showArrow={true}
              closeDelay={100}
            >
              <IconButton
                onPress={() => router.push("/accounts/journalentries/add")}
                color="primary"
              >
                <Plus size={16} />
              </IconButton>
            </Tooltip>
          )}
        </div>
      }
    >
      <JournalEntriesTable refreshKey={querry} />
    </ListLayout>
  );
};

export default Page;
