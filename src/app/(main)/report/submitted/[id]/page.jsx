"use client";
import { useParams } from "next/navigation";
import React from "react";
import CommingSoon from "@/components/CommingSoon";
import ReportView from "@/components/reports/reportSubmitted/ReportView";
const Page = () => {
  const { id } = useParams();
  return <div>{id && <ReportView id={id} />}</div>;
};

export default Page;
