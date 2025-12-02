"use client";
import FeedbackView from "@/components/feedback/FeedbackView";
import { useParams } from "next/navigation";
import React from "react";
const Page = () => {
  const { id } = useParams();
  return <div>{id && <FeedbackView id={id} />}</div>;
};

export default Page;
