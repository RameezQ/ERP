import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { enhancedFetch } from "@/lib/apiInterceptor";

export function useApi(endpoint, options = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const { autoFetch = false, ...fetchOptions } = options;

  const fetchData = useCallback(async (url, requestOptions = {}) => {
    setLoading(true);
    setError(null);

    try {
      const response = await enhancedFetch(url, {
        headers: {
          "Content-Type": "application/json",
          ...requestOptions.headers,
        },
        ...requestOptions,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP Error: ${response.status}`);
      }

      const result = await response.json();
      setData(result);
      return result;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  // GET request
  const get = useCallback(
    async (url = endpoint) => {
      return fetchData(url, { method: "GET", ...fetchOptions });
    },
    [endpoint, fetchData, fetchOptions]
  );

  // POST request
  const post = useCallback(
    async (body, url = endpoint) => {
      return fetchData(url, {
        method: "POST",
        body: JSON.stringify(body),
        ...fetchOptions,
      });
    },
    [endpoint, fetchData, fetchOptions]
  );

  // PUT request
  const put = useCallback(
    async (body, url = endpoint) => {
      return fetchData(url, {
        method: "PUT",
        body: JSON.stringify(body),
        ...fetchOptions,
      });
    },
    [endpoint, fetchData, fetchOptions]
  );

  // PATCH request
  const patch = useCallback(
    async (body, url = endpoint) => {
      return fetchData(url, {
        method: "PATCH",
        body: JSON.stringify(body),
        ...fetchOptions,
      });
    },
    [endpoint, fetchData, fetchOptions]
  );

  // DELETE request
  const del = useCallback(
    async (url = endpoint) => {
      return fetchData(url, {
        method: "DELETE",
        ...fetchOptions,
      });
    },
    [endpoint, fetchData, fetchOptions]
  );

  // Auto-fetch on mount if enabled
  useEffect(() => {
    if (autoFetch && endpoint) {
      get();
    }
  }, [autoFetch, endpoint, get]);

  // Refetch function
  const refetch = useCallback(() => {
    if (endpoint) {
      return get();
    }
  }, [endpoint, get]);

  return {
    data,
    loading,
    error,
    fetchData,
    get,
    post,
    put,
    patch,
    delete: del,
    refetch,
  };
}
