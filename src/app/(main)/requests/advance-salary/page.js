"use client";

import { useState, useEffect } from "react";
import { ListLayout } from "@/components/layouts";
import { employeeData } from "@/utils/metaData";
import { useAuth } from "@/lib/useAuth";
import { Loader2 } from "lucide-react";
import AdvanceForm from "@/components/actions/AdvanceForm";

export default function Actions() {
  const [loading, setLoading] = useState(true);
  const { user, isLoading: authLoading } = useAuth();

  // Optional: simulate a small delay or wait for auth to settle
  useEffect(() => {
    if (!authLoading) {
      setLoading(false);
    }
  }, [authLoading]);

  const handleRefresh = () => {
    // If needed, you can refetch user data here
    // But usually, auth user is managed globally
  };

  // Show loader while auth is resolving
  if (authLoading || loading || !user) {
    return (
      <ListLayout
        metaData={employeeData}
        isAction={true}
        showBack={true}
        showHome={true}
        isRefresh={false}
        actions={<div className="flex gap-5"></div>}
      >
        <div className="p-6 space-y-3">
          <div className="flex flex-col items-center justify-center py-16 animate-fadeIn">
            <Loader2 className="h-8 w-8 text-blue-500 animate-spin mb-3" />
            <p className="text-gray-500 font-medium">Loading Your profile...</p>
          </div>
        </div>
      </ListLayout>
    );
  }

  return (
    <ListLayout
      title="Advance Salary Request"
      isAction={true}
      showBack={true}
      showHome={true}
      isRefresh={false}
      actions={<div className="flex gap-5"></div>}
    >
      <div className="p-6 space-y-3 animate-fadeIn">
        <AdvanceForm user={user} />
      </div>
    </ListLayout>
  );
}