import axios, {
  AxiosResponse,
  AxiosError,
  InternalAxiosRequestConfig,
} from "axios";
import { logAPI, logError } from "../logger";

// Extend the interface to include metadata
interface CustomAxiosRequestConfig extends InternalAxiosRequestConfig {
  metadata?: {
    startTime: number;
  };
}

// Create axios instance with base configuration
const apiClient = axios.create({
  baseURL: process.env.API_URL || "/api",
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const startTime = Date.now();
    (config as CustomAxiosRequestConfig).metadata = { startTime };

    // Add auth token if available
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("auth-token");
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }

    return config;
  },
  (error) => {
    logError("API Request Error", error);
    return Promise.reject(error);
  }
);

// Response interceptor
apiClient.interceptors.response.use(
  (response: AxiosResponse) => {
    const duration =
      Date.now() -
      (response.config as CustomAxiosRequestConfig).metadata?.startTime!;
    logAPI(
      response.config.method?.toUpperCase() || "UNKNOWN",
      response.config.url || "",
      undefined,
      duration
    );
    return response;
  },
  (error: AxiosError) => {
    const duration = (error.config as CustomAxiosRequestConfig)?.metadata
      ?.startTime
      ? Date.now() -
        (error.config as CustomAxiosRequestConfig).metadata!.startTime
      : undefined;
    logError("API Response Error", {
      status: error.response?.status,
      message: error.message,
      url: error.config?.url,
      duration,
    });

    // Handle common error cases
    if (error.response?.status === 401) {
      // Unauthorized - redirect to login
      if (typeof window !== "undefined") {
        localStorage.removeItem("auth-token");
        window.location.href = "/login";
      }
    }

    return Promise.reject(error);
  }
);

// API methods
export const api = {
  // User endpoints
  users: {
    getAll: () => apiClient.get("/users"),
    getById: (id: string) => apiClient.get(`/users/${id}`),
    create: (data: any) => apiClient.post("/users", data),
    update: (id: string, data: any) => apiClient.put(`/users/${id}`, data),
    delete: (id: string) => apiClient.delete(`/users/${id}`),
  },

  // Employee endpoints
  employees: {
    getAll: (params?: any) => apiClient.get("/employees", { params }),
    getById: (id: string) => apiClient.get(`/employees/${id}`),
    create: (data: any) => apiClient.post("/employees", data),
    update: (id: string, data: any) => apiClient.put(`/employees/${id}`, data),
    delete: (id: string) => apiClient.delete(`/employees/${id}`),
    search: (query: string) => apiClient.get(`/employees/search?q=${query}`),
  },

  // Auth endpoints
  auth: {
    login: (credentials: { email: string; password: string }) =>
      apiClient.post("/auth/login", credentials),
    register: (data: any) => apiClient.post("/auth/register", data),
    logout: () => apiClient.post("/auth/logout"),
    forgotPassword: (email: string) =>
      apiClient.post("/auth/forgot-password", { email }),
    resetPassword: (token: string, password: string) =>
      apiClient.post("/auth/reset-password", { token, password }),
    verifyEmail: (token: string) =>
      apiClient.post("/auth/verify-email", { token }),
  },

  // Dashboard endpoints
  dashboard: {
    getStats: () => apiClient.get("/dashboard/stats"),
    getRecentActivity: () => apiClient.get("/dashboard/activity"),
  },

  // File upload
  upload: {
    file: (file: File, folder?: string) => {
      const formData = new FormData();
      formData.append("file", file);
      if (folder) formData.append("folder", folder);

      return apiClient.post("/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
    },
  },
};

export default apiClient;
