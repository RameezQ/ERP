"use client";
import { useState } from "react";
import { ListLayout } from "../layouts";
import { employeeData } from "@/utils/metaData";
import ResignationForm from "./ResignationForm";
import LeaveForm from "./LeaveForm";
import AdvanceForm from "./AdvanceForm";
import { useAuth } from "@/lib/useAuth";
import StatusChangeForm from "./StatusChangeForm";
import { useEmployees } from "@/hooks/useCrud";
import { Loader2 } from "lucide-react";

export default function Actions({ id }) {
  const [activeTab, setActiveTab] = useState("Resignation");
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const { useGetById } = useEmployees();
  const { data: userDetails, isLoading, isFetching, refetch } = useGetById(id);
  const handleRefresh = async () => {
    setLoading(true);
    await refetch();
    setLoading(false);
    isFetching;
  };

  const handleStatusUpdate = (updatedEmployee) => {
    console.log("Status updated:", updatedEmployee);
    // no need to set state manually since refetch keeps data fresh
    refetch();
  };


  return (
    <ListLayout
      title="Employee Status Update"
      isAction={true}
      showBack={true}
      showHome={true}
      handleRefresh={handleRefresh}
      actions={
        <div className="flex gap-5">{/* Add buttons if needed later */}</div>
      }>
      <div className="">
        {/* Tabs */}
        {/* <div className="flex gap-6 border-b border-gray-200">
          {tabs.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`pb-2 text-sm font-medium transition-all ${
                activeTab === tab
                  ? "text-blue-600 border-b-2 border-blue-500"
                  : "text-gray-600 hover:text-blue-600 hover:border-blue-500 border-b-2 border-transparent"
              }`}>
              {tab}
            </button>
          ))}
        </div> */}

        {/* Loading State */}
        {isLoading || isFetching || !userDetails ? (
          <div className="flex flex-col items-center justify-center py-16 animate-fadeIn">
            <Loader2 className="h-8 w-8 text-blue-500 animate-spin mb-3" />
            <p className="text-gray-500 font-medium">
              Fetching employee details...
            </p>
            {user && (
              <p className="text-xs text-gray-400 mt-2">
                User : {user.firstName}
              </p>
            )}
          </div>
        ) : (
          <div className="animate-fadeIn">
            {/* {activeTab === "Resignation" && (
              <ResignationForm className="cursor-pointer" user={userDetails} />
            )} */}
            <StatusChangeForm
              className="cursor-pointer"
              user={userDetails}
              onStatusUpdate={handleStatusUpdate}
            />
            {/* {activeTab === "Leave Request" && (
              <LeaveForm className="cursor-pointer" user={userDetails} />
            )}
            {activeTab === "Advance Salary" && (
              <AdvanceForm className="cursor-pointer" user={userDetails} />
            )} */}
          </div>
        )}
      </div>
    </ListLayout>
  );
}
