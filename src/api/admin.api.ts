import { apiClient } from './client';
import type { ApiFlat, ApiGate, ApiUser, ApiEntryLog, ApiSosAlert, ApiAnalytics, Role } from './types';

export const adminApi = {
  // Flats
  async listFlats(): Promise<ApiFlat[]> {
    return apiClient<ApiFlat[]>('/api/admin/flats');
  },

  async createFlat(wing: string, flatNumber: string): Promise<ApiFlat> {
    return apiClient<ApiFlat>('/api/admin/flats', {
      method: 'POST',
      body: { wing, flatNumber } as unknown as BodyInit,
    });
  },

  async updateFlat(id: string, updates: { wing?: string; flatNumber?: string }): Promise<ApiFlat> {
    return apiClient<ApiFlat>(`/api/admin/flats/${id}`, {
      method: 'PATCH',
      body: updates as unknown as BodyInit,
    });
  },

  async setFlatStatus(id: string, isActive: boolean): Promise<ApiFlat> {
    return apiClient<ApiFlat>(`/api/admin/flats/${id}/status`, {
      method: 'PATCH',
      body: { isActive } as unknown as BodyInit,
    });
  },

  // Gates
  async listGates(): Promise<ApiGate[]> {
    return apiClient<ApiGate[]>('/api/admin/gates');
  },

  async createGate(name: string, code: string, location?: string): Promise<ApiGate> {
    return apiClient<ApiGate>('/api/admin/gates', {
      method: 'POST',
      body: { name, code, location } as unknown as BodyInit,
    });
  },

  async updateGate(id: string, updates: { name?: string; code?: string; location?: string }): Promise<ApiGate> {
    return apiClient<ApiGate>(`/api/admin/gates/${id}`, {
      method: 'PATCH',
      body: updates as unknown as BodyInit,
    });
  },

  async setGateStatus(id: string, isActive: boolean): Promise<ApiGate> {
    return apiClient<ApiGate>(`/api/admin/gates/${id}/status`, {
      method: 'PATCH',
      body: { isActive } as unknown as BodyInit,
    });
  },

  // Users (Accounts)
  async listUsers(filter?: { role?: Role; isActive?: boolean; search?: string }): Promise<ApiUser[]> {
    return apiClient<ApiUser[]>('/api/admin/users', {
      params: filter,
    });
  },

  async createUser(payload: {
    fullName: string;
    username: string;
    password: string;
    role: 'RESIDENT' | 'GUARD';
    email?: string;
    phone?: string;
    flatId?: string;
    assignedGateIds?: string[];
  }): Promise<ApiUser> {
    return apiClient<ApiUser>('/api/admin/users', {
      method: 'POST',
      body: payload as unknown as BodyInit,
    });
  },

  async updateUser(id: string, updates: {
    fullName?: string;
    email?: string;
    phone?: string;
    password?: string;
    flatId?: string;
    assignedGateIds?: string[];
  }): Promise<ApiUser> {
    return apiClient<ApiUser>(`/api/admin/users/${id}`, {
      method: 'PATCH',
      body: updates as unknown as BodyInit,
    });
  },

  async setUserStatus(id: string, isActive: boolean): Promise<ApiUser> {
    return apiClient<ApiUser>(`/api/admin/users/${id}/status`, {
      method: 'PATCH',
      body: { isActive } as unknown as BodyInit,
    });
  },

  // Analytics & Reports
  async getAnalytics(): Promise<ApiAnalytics> {
    return apiClient<ApiAnalytics>('/api/admin/analytics');
  },

  async listEntries(params?: {
    gateId?: string;
    residentId?: string;
    startDate?: string;
    endDate?: string;
    limit?: number;
  }): Promise<ApiEntryLog[]> {
    return apiClient<ApiEntryLog[]>('/api/admin/entries', {
      params,
    });
  },

  async listSos(status?: string): Promise<ApiSosAlert[]> {
    return apiClient<ApiSosAlert[]>('/api/admin/sos', {
      params: { status },
    });
  },

  async exportEntriesCsv(): Promise<string> {
    return apiClient<string>('/api/admin/reports/export');
  },
};
