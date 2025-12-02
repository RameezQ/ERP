"use client";
import { useParams } from "next/navigation";
import React from "react";
import FeedbackView from "@/components/feedback/FeedbackView";
const Page = () => {
  const { id } = useParams();
  return <div>{id && <FeedbackView id={id} />}</div>;
};

export default Page;
