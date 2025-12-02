"use client";
import React, { useState } from "react";
import { ListLayout } from "@/components/layouts";
import { requestMetaData } from "@/utils/metaData";
import RequestTable from "@/components/hr/request/RequestTable";

const Page = ({ id }) => {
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
      <RequestTable querry={querry} id={id} />
    </ListLayout>
  );
};

export default Page;
