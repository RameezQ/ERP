"use server";

import { dbConnect } from "@/lib/dbConnect";
import User from "@/models/User";

export async function registerUser(formData) {
  try {
    // Extract data from FormData object
    const name = formData.get("name");
    const email = formData.get("email");
    const password = formData.get("password");
    const role = formData.get("role") || "employee";

    // Validate required fields
    if (!name || !email || !password) {
      return {
        success: false,
        error: "All fields are required",
        errorType: "validation",
        fieldErrors: {
          name: !name ? "Name is required" : undefined,
          email: !email ? "Email is required" : undefined,
          password: !password ? "Password is required" : undefined,
        },
      };
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return {
        success: false,
        error: "Please enter a valid email address",
        errorType: "validation",
        fieldErrors: {
          email: "Please enter a valid email address",
        },
      };
    }

    // Validate password length
    if (password.length < 8) {
      return {
        success: false,
        error: "Password must be at least 8 characters long",
        errorType: "validation",
        fieldErrors: {
          password: "Password must be at least 8 characters long",
        },
      };
    }

    await dbConnect();

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return {
        success: false,
        error: "User already exists with this email",
        errorType: "validation",
        fieldErrors: {
          email: "User already exists with this email",
        },
      };
    }

    // Create new user using the static method
    const userData = {
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      role,
    };

    const user = await User.createUser(userData);

    console.log("User registered successfully:", user.email);

    return {
      success: true,
      message: "User registered successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    };
  } catch (error) {
    console.error("Registration error:", error);

    // Handle validation errors
    if (error.name === "ValidationError") {
      const fieldErrors = {};
      Object.keys(error.errors).forEach((key) => {
        fieldErrors[key] = error.errors[key].message;
      });

      return {
        success: false,
        error: "Validation failed",
        errorType: "validation",
        fieldErrors,
      };
    }

    // Handle duplicate key errors
    if (error.code === 11000) {
      return {
        success: false,
        error: "Email address is already registered",
        errorType: "validation",
        fieldErrors: {
          email: "Email address is already registered",
        },
      };
    }

    return {
      success: false,
      error: error.message || "Registration failed",
    };
  }
}
