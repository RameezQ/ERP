"use client";
import ReportForm from "@/components/reports/ReportForm";
import { useParams } from "next/navigation";

export default function EmployeePage() {
  const { id } = useParams();

  return <ReportForm id={id} />;
}
