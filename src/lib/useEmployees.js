// src/hooks/useEmployees.js
'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api/client.js';
import { toast } from 'sonner';
import { TOAST_MESSAGES } from '../constants/index.js';

export function useEmployees(params) {
  return useQuery({
    queryKey: ['employees', params],
    queryFn: () => api.employees.getAll(params),
    select: (data) => data.data,
  });
}

export function useEmployee(id) {
  return useQuery({
    queryKey: ['employee', id],
    queryFn: () => api.employees.getById(id),
    select: (data) => data.data,
    enabled: !!id,
  });
}

export function useCreateEmployee() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: api.employees.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success(TOAST_MESSAGES.SUCCESS.EMPLOYEE_CREATED);
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || TOAST_MESSAGES.ERROR.GENERIC);
    },
  });
}

export function useUpdateEmployee() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }) => api.employees.update(id, data),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      queryClient.invalidateQueries({ queryKey: ['employee', id] });
      toast.success(TOAST_MESSAGES.SUCCESS.EMPLOYEE_UPDATED);
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || TOAST_MESSAGES.ERROR.GENERIC);
    },
  });
}

export function useDeleteEmployee() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: api.employees.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success(TOAST_MESSAGES.SUCCESS.EMPLOYEE_DELETED);
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || TOAST_MESSAGES.ERROR.GENERIC);
    },
  });
}

export function useSearchEmployees(query) {
  return useQuery({
    queryKey: ['employees', 'search', query],
    queryFn: () => api.employees.search(query),
    select: (data) => data.data,
    enabled: !!query && query.length > 2,
    staleTime: 30 * 1000, // 30 seconds
  });
}
