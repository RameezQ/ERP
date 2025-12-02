"use client";
import Actions from "@/components/actions/Actions";
import { useParams, useRouter } from "next/navigation";

const Page = () => {
  const { id } = useParams();
  return <Actions id={id} />;
};

export default Page;
