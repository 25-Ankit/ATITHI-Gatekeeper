import { apiClient } from './client';
import type { ApiVisitorPass, ApiRecurringPass, ApiEntryLog, ApiSosAlert, PassStatus, RecurringPassStatus } from './types';

export const residentApi = {
  // Visitor Passes
  async listPasses(status?: PassStatus): Promise<ApiVisitorPass[]> {
    return apiClient<ApiVisitorPass[]>('/api/resident/visitor-passes', {
      params: { status },
    });
  },

  async createPass(payload: {
    visitorName: string;
    visitorPhone?: string;
    purpose?: string;
    validFrom?: string;
    expiresAt?: string;
  }): Promise<ApiVisitorPass & { pin: string }> {
    return apiClient<ApiVisitorPass & { pin: string }>('/api/resident/visitor-passes', {
      method: 'POST',
      body: payload as unknown as BodyInit,
    });
  },

  async getPass(id: string): Promise<ApiVisitorPass> {
    return apiClient<ApiVisitorPass>(`/api/resident/visitor-passes/${id}`);
  },

  async revokePass(id: string): Promise<ApiVisitorPass> {
    return apiClient<ApiVisitorPass>(`/api/resident/visitor-passes/${id}/revoke`, {
      method: 'POST',
      body: {} as unknown as BodyInit,
    });
  },

  // Walk-in Visitor Requests
  async listWalkIns(): Promise<ApiEntryLog[]> {
    return apiClient<ApiEntryLog[]>('/api/resident/walk-ins');
  },

  async approveWalkIn(id: string): Promise<ApiEntryLog> {
    return apiClient<ApiEntryLog>(`/api/resident/walk-ins/${id}/approve`, {
      method: 'POST',
      body: {} as unknown as BodyInit,
    });
  },

  async rejectWalkIn(id: string, rejectionReason?: string): Promise<ApiEntryLog> {
    return apiClient<ApiEntryLog>(`/api/resident/walk-ins/${id}/reject`, {
      method: 'POST',
      body: { rejectionReason } as unknown as BodyInit,
    });
  },

  // Recurring Staff Passes
  async listRecurringPasses(status?: RecurringPassStatus): Promise<ApiRecurringPass[]> {
    return apiClient<ApiRecurringPass[]>('/api/resident/recurring-passes', {
      params: { status },
    });
  },

  async createRecurringPass(payload: {
    staffName: string;
    staffType: string;
    phone?: string;
    validUntil?: string | null;
  }): Promise<ApiRecurringPass> {
    return apiClient<ApiRecurringPass>('/api/resident/recurring-passes', {
      method: 'POST',
      body: payload as unknown as BodyInit,
    });
  },

  async updateRecurringPass(id: string, payload: {
    staffName?: string;
    staffType?: string;
    phone?: string;
    validUntil?: string | null;
  }): Promise<ApiRecurringPass> {
    return apiClient<ApiRecurringPass>(`/api/resident/recurring-passes/${id}`, {
      method: 'PATCH',
      body: payload as unknown as BodyInit,
    });
  },

  async setRecurringPassStatus(id: string, status: RecurringPassStatus): Promise<ApiRecurringPass> {
    return apiClient<ApiRecurringPass>(`/api/resident/recurring-passes/${id}/status`, {
      method: 'PATCH',
      body: { status } as unknown as BodyInit,
    });
  },

  // Emergency SOS
  async triggerSos(): Promise<ApiSosAlert> {
    return apiClient<ApiSosAlert>('/api/resident/sos', {
      method: 'POST',
      body: {} as unknown as BodyInit,
    });
  },

  // Visitor Entry History
  async listEntries(): Promise<ApiEntryLog[]> {
    return apiClient<ApiEntryLog[]>('/api/resident/entries');
  },
};
