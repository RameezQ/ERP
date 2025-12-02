"use client";
import React, { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import EmployeeDetail from "@/components/hr/employees/EmployeeDetail";

const Page = () => {
  const { id } = useParams();

  return <EmployeeDetail id={id} />;
};

export default Page;
