// app/employee/[id]/page.js
"use client";
import EmployeeForm from "@/components/hr/employees/EmployeeForm";
import { useParams } from "next/navigation";

export default function EmployeePage() {
  const { id } = useParams();

  return <EmployeeForm id={id} isHeaderShow={false} />;
}
