"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Card, Input, Button, Alert } from "@heroui/react";
import { AtSign, MailCheck } from "lucide-react";
import Image from "next/image";
import InputField from "@/components/reports/InputFiled";

export default function ForgetPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!email) {
      setError("Email is required.");
      return;
    }

    if (!/\S+@\S+\.\S+/.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    setIsLoading(true);
    try {
      // Simulate API request
      await new Promise((res) => setTimeout(res, 2000));
      setSuccess("Password reset email sent. Check your inbox.");
      setEmail("");
    } catch (err) {
      setError("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="w-[450px] p-10 rounded-2xl shadow-2xl space-y-6 border">
      <div className="flex flex-col items-center space-y-2">
        <img
          src="/logo.png"
          alt="Logo"
          className="w-24 h-24 mx-auto object-contain"
        />
        <h1 className="text-2xl font-semibold text-gray-800">
          Forgot Password
        </h1>
        <p className="text-sm text-gray-600 text-center">
          Enter your email address and we’ll send you a link to reset your
          password.
        </p>
      </div>

      {error && (
        <Alert color="danger" className="text-xs" dismissible onDismiss={() => setError("")}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert color="success" dismissible onDismiss={() => setSuccess("")}>
          {success}
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <InputField
          type="email"
          name="email"
          label="Email"
          labelPlacement="outside"
          placeholder="Enter your email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          startContent={<AtSign className="w-5 h-5 text-gray-500" />}
          isInvalid={!!error && !success}
          errorMessage={!!error && !success ? error : undefined}
        />

        <Button
          type="submit"
          variant="ghost"
          isLoading={isLoading}
          className="w-full"
          startContent={<MailCheck className="w-5 h-5" />}
        >
          Send Reset Link
        </Button>
      </form>

      <p className="text-center text-sm text-gray-600 pt-4">
        Remembered your password?{" "}
        <Link
          href="/login"
          className="text-blue-600 hover:underline font-semibold"
        >
          Login
        </Link>
      </p>
    </Card>
  );
}
