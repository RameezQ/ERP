import apiClient from "./apiClient";

/**
 * Generic CRUD operations for any resource
 * @param {string} resource - The API resource endpoint (e.g., 'setup/designations')
 * @param {Object} options - Additional options for customization
 */
export const createCrudApi = (resource, options = {}) => {
  const {
    transformRequest = (data) => data,
    transformResponse = (data) => data,
    defaultParams = {},
  } = options;

  return {
    // GET all items
    getAll: async (params = {}) => {
      try {
        const response = await apiClient.get(`/${resource}`, {
          params: { ...defaultParams, ...params },
        });
        return transformResponse(response.data);
      } catch (error) {
        throw error;
      }
    },

    // GET single item by ID
    getById: async (id, params = {}) => {
      try {
        const response = await apiClient.get(`/${resource}/${id}`, {
          params: { ...defaultParams, ...params },
        });
        return transformResponse(response.data);
      } catch (error) {
        throw error;
      }
    },

    // CREATE new item
    create: async (data, userId) => {
      try {
        const payload = transformRequest({
          ...data,
          createdBy: userId,
        });
        const response = await apiClient.post(`/${resource}`, payload);
        return transformResponse(response.data);
      } catch (error) {
        throw error;
      }
    },

    // UPDATE existing item
    update: async (id, data, userId) => {
      try {
        const payload = transformRequest({
          ...data,
          updatedBy: userId,
        });
        const response = await apiClient.put(`/${resource}/${id}`, payload);
        return transformResponse(response.data);
      } catch (error) {
        throw error;
      }
    },

    // PATCH existing item (partial update)
    patch: async (id, data, userId) => {
      try {
        const payload = transformRequest({
          ...data,
          updatedBy: userId,
        });
        const response = await apiClient.patch(`/${resource}/${id}`, payload);
        return transformResponse(response.data);
      } catch (error) {
        throw error;
      }
    },

    // DELETE item
    delete: async (id, userId) => {
      try {
        const response = await apiClient.delete(`/${resource}/${id}`, {
          data: { deletedBy: userId },
        });
        return transformResponse(response.data);
      } catch (error) {
        throw error;
      }
    },

    // BULK operations
    bulkCreate: async (items, userId) => {
      try {
        const payload = items.map((item) =>
          transformRequest({ ...item, createdBy: userId })
        );
        const response = await apiClient.post(`/${resource}/bulk`, payload);
        return transformResponse(response.data);
      } catch (error) {
        throw error;
      }
    },

    bulkUpdate: async (updates, userId) => {
      try {
        const payload = updates.map((update) =>
          transformRequest({ ...update, updatedBy: userId })
        );
        const response = await apiClient.put(`/${resource}/bulk`, payload);
        return transformResponse(response.data);
      } catch (error) {
        throw error;
      }
    },

    bulkDelete: async (ids, userId) => {
      try {
        const response = await apiClient.delete(`/${resource}/bulk`, {
          data: { ids, deletedBy: userId },
        });
        return transformResponse(response.data);
      } catch (error) {
        throw error;
      }
    },
  };
};

// Pre-configured API clients for common resources
export const designationsApi = createCrudApi("setup/designations", {
  transformResponse: (data) => {
    // Handle single designation response (POST/PUT returns { designation: {...} })
    if (data.designation) {
      return data;
    }
    // Handle list response (GET returns { designations: [...] })
    return {
      ...data,
      designations: data.designations || [],
    };
  },
});
export const skillsApi = createCrudApi("skills", {
  transformResponse: (data) => {
    // Handle single skill response
    if (data.skill) {
      return data;
    }
    // Handle list response
    return {
      ...data,
      skills: data.skills || [],
    };
  },
});
export const attendanceApi = createCrudApi("attendance", {
  transformResponse: (data) => {
    // Handle single attendance response (POST/PUT returns { attendance: {...} })
    if (data) {
      return data;
    }
  },
});
export const departmentsApi = createCrudApi("setup/departments", {
  transformResponse: (data) => {
    if (data.department) {
      return data;
    }
    return {
      ...data,
      departments: data.departments || [],
    };
  },
});

export const companiesApi = createCrudApi("setup/companies", {
  transformResponse: (data) => {
    if (data.company) {
      return data;
    }
    return {
      ...data,
      companies: data.companies || [],
    };
  },
});
export const employeesApi = createCrudApi("employees", {
  transformResponse: (data) => {
    if (data.employee) {
      return data;
    }
    return {
      ...data,
      employees: data.employees || [],
    };
  },
});
export const teamsApi = createCrudApi("setup/team", {
  transformResponse: (data) => {
    if (data.team) return data; // Single team (POST/PUT)
    return {
      data,
      // teams: data || [], // List (GET)
    };
  },
});

export const usersApi = createCrudApi("users", {
  transformResponse: (data) => {
    // If Next API returned an array directly
    if (Array.isArray(data)) return { users: data };
    // If a single user returned
    if (data?.user) return { user: data.user };
    // If response shape is { users: [...] }
    if (Array.isArray(data?.users)) {
      return {
        users: data.users,
        total: data.total,
        page: data.page,
        limit: data.limit,
      };
    }
    // If response shape is { data: [...], total, page, limit }
    if (Array.isArray(data?.data)) {
      return {
        users: data.data,
        total: data.total,
        page: data.page,
        limit: data.limit,
      };
    }
    return { users: [] };
  },
});

// Request hierarchy API
export const requestHierarchyApi = createCrudApi("settings/request-hierarchy", {
  transformResponse: (data) => {
    // Array
    if (Array.isArray(data)) return { hierarchies: data };
    // Single
    if (data?.hierarchy) return data;
    // Standard list
    if (Array.isArray(data?.hierarchies))
      return { ...data, hierarchies: data.hierarchies };
    if (Array.isArray(data?.data)) return { ...data, hierarchies: data.data };
    return { hierarchies: [] };
  },
});

// Tasks API (targets Next.js route under baseURL /api)
// Normalize potential DatePicker values (DateValue/CalendarDate) to ISO string
const normalizeDueDate = (value) => {
  if (value == null) return value;
  try {
    // If it's already a JS Date or a parseable string
    if (value instanceof Date || typeof value === "string") {
      const d = new Date(value);
      return Number.isNaN(d.getTime()) ? value : d.toISOString();
    }
    // Support @internationalized/date DateValue (CalendarDate, ZonedDateTime)
    if (typeof value === "object") {
      if (typeof value.toDate === "function") {
        // Prefer UTC to avoid TZ drift
        const d = value.toDate?.("UTC") || value.toDate?.();
        if (d instanceof Date && !Number.isNaN(d.getTime()))
          return d.toISOString();
      }
      const { year, month, day } = value || {};
      if (
        typeof year === "number" &&
        typeof month === "number" &&
        typeof day === "number"
      ) {
        // Construct midnight UTC to make it deterministic
        const d = new Date(Date.UTC(year, month - 1, day));
        if (!Number.isNaN(d.getTime())) return d.toISOString();
      }
    }
  } catch (_) {
    // fallthrough – return original value
  }
  return value;
};

export const tasksApi = createCrudApi("tasks", {
  transformRequest: (data) => {
    const payload = { ...data };
    if (Object.prototype.hasOwnProperty.call(payload, "dueDate")) {
      payload.dueDate = normalizeDueDate(payload.dueDate);
    }
    return payload;
  },
  transformResponse: (data) => {
    // Handle array response
    if (Array.isArray(data)) {
      const total = data.length;
      return {
        tasks: data,
        total,
        page: 1,
        pageSize: total,
        totalPages: total ? 1 : 0,
      };
    }
    // Handle single task object
    if (data.task) {
      return data;
    }
    // Standard list shape
    const tasks = data.tasks || data.result || [];
    const total =
      data.total ??
      data.count ??
      data.totalRecords ??
      (Array.isArray(tasks) ? tasks.length : 0);
    const page = data.page ?? data.currentPage ?? 1;
    const pageSize =
      data.pageSize ?? data.limit ?? data.page_size ?? data.perPage ?? 10;
    const totalPages =
      data.totalPages ?? (pageSize > 0 ? Math.ceil(total / pageSize) : 0);
    return {
      ...data,
      tasks,
      total,
      page,
      pageSize,
      totalPages,
    };
  },
});

// Notifications API
export const notificationsApi = createCrudApi("notifications", {
  transformResponse: (data) => {
    if (Array.isArray(data)) {
      return { notifications: data };
    }
    if (data.notification) {
      return data;
    }
    return {
      ...data,
      notifications: data.notifications || data.result || [],
    };
  },
});

// Payroll: Allowances
export const allowancesApi = createCrudApi("payroll/allowances", {
  transformResponse: (data) => {
    if (data.allowance) return data;
    return { ...data, allowances: data.allowances || data || [] };
  },
});

// Payroll: Deductions
export const deductionsApi = createCrudApi("payroll/deductions", {
  transformResponse: (data) => {
    if (data.deduction) return data;
    return { ...data, deductions: data.deductions || data || [] };
  },
});

// Custom API methods for specific needs
export const customApi = {
  // Auth related
  login: async (credentials) => {
    try {
      const response = await apiClient.post("/auth/login", credentials);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  logout: async () => {
    try {
      const response = await apiClient.post("/auth/logout");
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Dashboard stats
  getDashboardStats: async (params = {}) => {
    try {
      const response = await apiClient.get("/dashboard/stats", { params });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // File upload
  uploadFile: async (file, path = "uploads") => {
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("path", path);

      const response = await apiClient.post("/upload", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  },
};

export default apiClient;
