"use client";
import { PrimaryButton } from "@/components/ui";
import { useAuth } from "@/lib/useAuth";
import { Plus } from "lucide-react";
import React from "react";

const SurveyTopbar = ({ onCreate }) => {
  const { permissions } = useAuth();
  let canCreate= permissions?.hasPermission?.("report_templates.create")
  return (
    <div className="pb-5 flex items-center justify-between">
      <div>
        <h1 className="text-[#212121] font-semibold text-[22px] ">
          Reports
        </h1>
        <p className="font-normal text-[#595959] text-sm ">
          Responses from Reports
        </p>
      </div>

     {canCreate&& <PrimaryButton
        size="sm"
        className="flex items-center gap-2 px-4 py-2"
        onClick={onCreate}

      >
        <Plus size={16} />
       
      </PrimaryButton>}
    </div>
  );
};

export default SurveyTopbar;
