// app/employee/[id]/page.js
"use client";
import EmployeeDetail from "@/components/hr/employees/EmployeeDetail";
import { useParams } from "next/navigation";

export default function EmployeePage() {
  const { id } = useParams();

  return <EmployeeDetail id={id} />;
}
