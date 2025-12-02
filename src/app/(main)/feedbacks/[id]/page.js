"use client";
import { useParams } from "next/navigation";
import FeedbackForm from "@/components/feedback/FeedbackForm";


export default function page() {
  const { id } = useParams();

  return <FeedbackForm id={id} />;
}
