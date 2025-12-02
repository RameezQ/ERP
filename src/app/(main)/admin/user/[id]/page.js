// app/user/[id]/page.js
"use client";
import AddUser from "@/components/user/AddUser";
import { useParams } from "next/navigation";

export default function UserPage() {
  const { id } = useParams();

  return <AddUser id={id} />;
}
