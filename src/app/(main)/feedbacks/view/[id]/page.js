import React from "react";
import ViewFeedback from "../../../../../components/feedback/ViewFeedback";

const page = ({ Id = null }) => {
  return (
    <div>
      <ViewFeedback Id={Id} />
    </div>
  );
};

export default page;
