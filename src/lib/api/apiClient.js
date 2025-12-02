import axios from "axios";
import { getSession } from "next-auth/react";

// Create axios instance with base configuration
const apiClient = axios.create({
  baseURL: "/api/",
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor to add auth token and selected company IDs
apiClient.interceptors.request.use(
  async (config) => {
    try {
      // Only try to get session on client side
      if (typeof window !== "undefined") {
        const session = await getSession();
        if (session?.accessToken) {
          config.headers.Authorization = `Bearer ${session.accessToken}`;
        }

        // Add selected company IDs header
        const { getGlobalSelectedCompanyIds } = await import(
          "@/lib/apiInterceptor"
        );
        const selectedCompanyIds = getGlobalSelectedCompanyIds();
        if (selectedCompanyIds.length > 0) {
          config.headers["x-selected-company-ids"] =
            JSON.stringify(selectedCompanyIds);
        }
      }
    } catch (error) {
      console.error("Error getting session:", error);
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const { response } = error;

    if (response?.status === 401) {
      // Handle unauthorized access
      if (typeof window !== "undefined") {
        window.location.href = "/login";
      }
    }

    // Return a more user-friendly error
    const errorMessage =
      response?.data?.message ||
      response?.data?.error ||
      error.message ||
      "Something went wrong";

    return Promise.reject({
      ...error,
      message: errorMessage,
      status: response?.status,
    });
  }
);

export default apiClient;
