"use client";
import React, { useState } from "react";
import RequestTable from "../../../components/hr/request/RequestTable";
import { ListLayout } from "@/components/layouts";
import { requestMetaData } from "@/utils/metaData";
import { PrimaryButton, SecButton } from "@/components/ui";
import { RefreshCcw, Loader2 } from "lucide-react";
import { useAuth } from "@/lib/useAuth";

const Page = () => {
  const [querry, setquerry] = useState(0);
  const handleRefresh = () => {
    setquerry((prev) => prev + 1);
  };

  return (
    <ListLayout
      metaData={requestMetaData}
      showBack={true}
      showHome={true}
      handleRefresh={handleRefresh}
      actions={<div className="flex gap-3"></div>}
    >
      <RequestTable querry={querry} />
    </ListLayout>
  );
};

export default Page;
