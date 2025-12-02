import HrSettings from "@/components/hr/setting/HrSettings";
import React from "react";

const HrSettingsPage = () => {
  const companyId = "66b0d90e4b4091e23c7ffe38"; // Get from context or props

  return (
    <div className="container mx-auto p-6">
      <HrSettings companyId={companyId} />
    </div>
  );
};

export default HrSettingsPage;
