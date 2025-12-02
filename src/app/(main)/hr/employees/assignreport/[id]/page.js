"use client";
import React, { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import AssignReport from "@/components/reports/AssignReport";

const Page = () => {
  const { id } = useParams();

  if (!id) {
    return <div>Loading employee data...</div>;
  }

  return <AssignReport id={id} />;
};

export default Page;
