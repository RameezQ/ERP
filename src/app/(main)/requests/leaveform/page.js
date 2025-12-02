"use client";

import { useState, useEffect } from "react";
import { ListLayout } from "@/components/layouts";
import { employeeData, leavequestFormData } from "@/utils/metaData";
import { useAuth } from "@/lib/useAuth";
import { Loader2 } from "lucide-react";
import LeaveForm from "@/components/actions/LeaveForm";

export default function Actions() {
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  return (
    <ListLayout
      metaData={leavequestFormData}
      isAction={true}
      showBack={true}
      showHome={true}
      isRefresh={false}
      actions={<div className="flex gap-5"></div>}
    >
      <div className="p-6 space-y-3 animate-fadeIn">
        <LeaveForm user={user} />
      </div>
    </ListLayout>
  );
}
