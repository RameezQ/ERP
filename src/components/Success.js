"use client";

import React from "react";
import { CheckCircle2, ArrowRight, PlusIcon } from "lucide-react";
import PrimaryButton from "./ui/PrimaryButton";
import SecButton from "./ui/SecButton";
import { useRouter } from "next/navigation";

const Success = ({ onClose }) => {
  const router = useRouter();
  return (
    <div className="flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full text-center bg-white shadow-lg rounded-2xl p-8">
        <div className="flex justify-center mb-6">
          <CheckCircle2 className="text-green-500" size={64} />
        </div>
        <h2 className="text-2xl font-bold text-gray-800 mb-2">
          Form Submitted Successfully!
        </h2>
        <p className="text-gray-600 mb-6">
          Thank you for your submission. We’ve received your information and
          will get back to you shortly.
        </p>
        <div>
          <div className="mt-4 ">
            <SecButton
              onClick={() => {
                onClose();
              }}
            >
              Submit Another Form
              <PlusIcon size={18} />
            </SecButton>
          </div>
          <div className="mt-4 ">
            <PrimaryButton
              onClick={() => {
                router.push("/dashboard");
              }}
            >
              Go to Dashboard
              <ArrowRight size={18} />
            </PrimaryButton>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Success;
