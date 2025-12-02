"use client";
import { Card, CardBody } from "@heroui/react";
import { Mail } from "lucide-react";
import EmailForm from "@/components/EmailForm";
import { ListLayout } from "@/components/layouts";
import { Email } from "@/utils/metaData";

export default function EmailPage() {
  return (
    <ListLayout
      metaData={Email}
      
      showBack={true}
      showHome={true}
      actions={
        <div className="flex gap-5">
          {/* You can add search/filter buttons back here if needed */}
        </div>
      }
    >
      <EmailForm />
    </ListLayout>
  );
}
