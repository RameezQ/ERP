import ViewReport from "@/components/reports/ViewReport";
import React from "react";

const page = ({ Id=null }) => {
  return (
    <div>
      <ViewReport Id={Id} />
    </div>
  );
};

export default page;
