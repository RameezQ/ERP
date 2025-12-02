// app/login/page.js
"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Input, Button, Card } from "@heroui/react";
import { Lock, AtSign, Eye, EyeOff, LogIn } from "lucide-react";
import { toast } from "sonner";
import Image from "next/image";
import InputField from "@/components/reports/InputFiled";

const validateField = (name, value) => {
  if (name === "email") {
    if (!value) return "Email is required.";
    if (!/\S+@\S+\.\S+/.test(value)) return "Email address is invalid.";
  }
  if (name === "password") {
    if (!value) return "Password is required.";
    if (value.length < 6) return "Password must be at least 6 characters.";
  }
  return "";
};

export default function LoginPage() {
  const [formData, setFormData] = useState({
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
    setErrors((prev) => ({ ...prev, [name]: validateField(name, value) }));
  };

  const validateOnSubmit = () => {
    const emailError = validateField("email", formData.email);
    const passwordError = validateField("password", formData.password);
    const newErrors = {};
    if (emailError) newErrors.email = emailError;
    if (passwordError) newErrors.password = passwordError;
    setErrors(newErrors);
    return Object.keys(newErrors).length > 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (validateOnSubmit()) return;
    setIsLoading(true);
    try {
      const result = await signIn("credentials", {
        redirect: false,
        email: formData.email,
        password: formData.password,
      });
      if (result.error) {
        toast.error("Invalid credentials. Please try again.");
      } else if (result.ok) {
        toast.success("Signed in successfully!");
        console.log("Sign-in result:", result);

        setTimeout(() => router.replace("/employee-dashboard"), 500);
      }
    } catch (error) {
      toast.error("Could not connect to the server.");
      console.error("Sign-in error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen ">
      <Card className="w-[450px] max-w-md p-10 rounded-2xl border border-gray-200 shadow-2xl space-y-8">
        <div className="text-center space-y-2">
          <img
            src="/logo.png"
            alt="Logo"
            className="w-24 h-24 mx-auto object-contain"
          />
          <h1 className="text-3xl font-semibold text-gray-800">
            Welcome Admin
          </h1>
        </div>
        <form onSubmit={handleSubmit} className="space-y-6">
          <InputField
            name="email"
            type="email"
            label="Email"
            placeholder="Enter your email"
            value={formData.email}
            onChange={handleInputChange}
            startContent={<AtSign className="w-5 h-5 text-gray-500" />}
            isInvalid={!!errors.email}
            errorMessage={errors.email}
          />
          <InputField
            name="password"
            type={showPassword ? "text" : "password"}
            label="Password"
            placeholder="Enter your password"
            value={formData.password}
            onChange={handleInputChange}
            startContent={<Lock className="w-5 h-5 text-gray-500" />}
            endContent={
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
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
          <div className="flex justify-end text-sm">
            <Link
              href="/forgetPassword"
              className="font-medium text-blue-600 hover:underline"
            >
              Forgot Password?
            </Link>
          </div>
          <Button
            type="submit"
            variant="ghost"
            isLoading={isLoading}
            className="w-full "
            startContent={<LogIn className="w-5 h-5" />}
          >
            Sign In
          </Button>
        </form>
        {/* <p className="text-center text-sm text-gray-600 pt-4">
          Already have an account?{" "}
          <Link
            href="/register"
            className="font-semibold text-blue-600 hover:underline"
          >
            Sign up
          </Link>
        </p> */}
      </Card>
    </div>
  );
}
