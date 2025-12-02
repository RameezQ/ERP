"use client";

import { useState, useEffect } from "react";
import { ListLayout } from "@/components/layouts";
import { employeeData } from "@/utils/metaData";
import { useAuth } from "@/lib/useAuth";
import { Loader2 } from "lucide-react";
import RequestTable from "@/components/hr/request/RequestTable";
import ResignationForm from "@/components/actions/ResignationForm";

export default function Actions() {
  const [loading, setLoading] = useState(true);
  const { user, isLoading: authLoading } = useAuth();
  const [querry, setquerry] = useState(0);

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
            <p className="text-gray-500 font-medium">Loading your profile...</p>
          </div>
        </div>
      </ListLayout>
    );
  }

  return (
    <ListLayout
     title="Resignation Form"
      isAction={true}
      showBack={true}
      showHome={true}
      isRefresh={false}
      actions={<div className="flex gap-5"></div>}
    >
      <div className="p-6 space-y-3 animate-fadeIn">
        <ResignationForm user={user} onSubmitted={() => setquerry((p) => p + 1)} />
       
      </div>
    </ListLayout>
  );
}
