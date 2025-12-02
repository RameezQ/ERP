// src/app/(main)/settings/page.js
"use client";
import React, { useState } from "react";
import { Card, CardBody, CardHeader } from "@heroui/react";
import {
  Mail,
  ArrowRight,
  CalendarDays,
  HandCoins,
  CreditCardIcon,
} from "lucide-react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { requestMetaData, Requests } from "@/utils/metaData";
import { ListLayout } from "@/components/layouts";
import RequestTable from "../../../components/hr/request/RequestTable";

export default function SettingsPage() {
  const [querry, setquerry] = useState(0);
  const handleRefresh = () => {
    setquerry((prev) => prev + 1);
  };

  const settingsModules = [
    {
      key: "email",
      title: "Resignation",
      description: "Manage resignation requests and approval workflow",
      icon: <Mail className="h-6 w-6" />,
      href: "/requests/resignation",
      color: "primary",
    },
    {
      key: "leave",
      title: "Leave Requests",
      description: "Manage employee leave applications and approvals",
      icon: <CalendarDays className="h-6 w-6" />,
      href: "/requests/leaveform",
      color: "secondary",
    },

    {
      key: "advance-salary",
      title: "Advance Salary",
      description:
        "Handle employee advance salary requests and repayment tracking",
      icon: <HandCoins className="h-6 w-6" />,
      href: "/requests/advance-salary",
      color: "success",
    },
    {
      key: "loan-request",
      title: "Loan Request",
      description: "Employee Loan Application Form",
      icon: <CreditCardIcon className="h-6 w-6" />,
      href: "/requests/loan-request",
      color: "danger",
    },
  ];

  return (
    <ListLayout
      metaData={requestMetaData}
      showBack={true}
      showHome={true}
      handleRefresh={handleRefresh}
      actions={<div className="flex gap-3"></div>}>
      <div className="container mx-auto space-y-6">
        {/* Settings Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {settingsModules.map((module) => (
            <Card
              key={module.key}
              className="hover:shadow-lg transition-all cursor-pointer group"
              as={Link}
              href={module.href}
              isPressable>
              <CardHeader className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className={`p-2 rounded-lg bg-${module.color}-100 text-${module.color}-600`}>
                    {module.icon}
                  </div>
                  <div>
                    <h3 className="font-semibold group-hover:text-primary">
                      {module.title}
                    </h3>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <ArrowRight className="h-4 w-4 text-gray-400 group-hover:text-primary transition-colors" />
                </div>
              </CardHeader>
              <CardBody className="pt-0">
                <p className="text-sm text-gray-600">{module.description}</p>
              </CardBody>
            </Card>
          ))}
        </div>

        <RequestTable querry={querry} />
      </div>
    </ListLayout>
  );
}
