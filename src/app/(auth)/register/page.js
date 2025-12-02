// app/register/page.js
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Input, Button, Card } from "@heroui/react";
import { Lock, AtSign, UserPlus, User, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { registerUser as register } from "@/actions/auth";
import InputField from "@/components/reports/InputFiled";

export default function Register() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
  });
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setErrors({});

    const formPayload = new FormData();
    formPayload.append("name", formData.name);
    formPayload.append("email", formData.email);
    formPayload.append("password", formData.password);

    const result = await register(formPayload);

    if (result.success) {
      toast.success(result.message);
      setTimeout(() => {
        router.push("/login");
      }, 1500);
    } else {
      if (result.errorType === "validation" && result.fieldErrors) {
        setErrors(result.fieldErrors);
      }
      toast.error(result.error || "Registration failed");
    }

    setIsLoading(false);
  };

  return (
    <div className="flex items-center justify-center min-h-screen">
      <Card className="w-[450px] max-w-md p-10 rounded-2xl shadow-2xl space-y-8 border">
        <div className="text-center space-y-2">
          <img
            src="/logo.png"
            alt="Logo"
            className="w-24 h-24 mx-auto object-contain"
          />
          <h1 className="text-3xl font-semibold text-gray-800">
            Create Account
          </h1>
        </div>
        <form onSubmit={handleSubmit} className="space-y-6">
          <InputField
            name="name"
            label="Name"
            placeholder="Enter your full name"
            startContent={<User className="w-5 h-5 text-gray-500" />}
            value={formData.name}
            onChange={handleInputChange}
            isInvalid={!!errors.name}
            errorMessage={errors.name}
          />
          <InputField
            name="email"
            type="email"
            label="Email"
            placeholder="Enter your email"
            startContent={<AtSign className="w-5 h-5 text-gray-500" />}
            value={formData.email}
            onChange={handleInputChange}
            isInvalid={!!errors.email}
            errorMessage={errors.email}
          />
          <InputField
            name="password"
            type={showPassword ? "text" : "password"}
            label="Password"
            placeholder="Create a password (min. 8 characters)"
            startContent={<Lock className="w-5 h-5 text-gray-500" />}
            value={formData.password}
            onChange={handleInputChange}
            endContent={
              <button
                type="button"
                onClick={() => setShowPassword((p) => !p)}
                className="focus:outline-none"
                aria-label="Toggle password visibility"
              >
                {showPassword ? (
                  <EyeOff className="w-5 h-5 text-gray-500" />
                ) : (
                  <Eye className="w-5 h-5 text-gray-500" />
                )}
              </button>
            }
            isInvalid={!!errors.password}
            errorMessage={errors.password}
          />
          <Button
            type="submit"
            isLoading={isLoading}
           variant="ghost"
            className="w-full"
            startContent={<UserPlus className="w-5 h-5" />}
          >
            Sign Up
          </Button>
        </form>
        <p className="text-center text-sm text-gray-600 pt-4">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-blue-600 hover:underline"
          >
            Sign in
          </Link>
        </p>
      </Card>
    </div>
  );
}
