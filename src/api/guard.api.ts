import { apiClient } from './client';
import type { ApiEntryLog, ApiRecurringPass, ApiSosAlert, VerifyPassResponse } from './types';

export const guardApi = {
  // Visitor Pass PIN Verification
  async verifyPass(pin: string, gateId: string): Promise<VerifyPassResponse> {
    return apiClient<VerifyPassResponse>('/api/guard/visitor-passes/verify', {
      method: 'POST',
      body: { pin, gateId } as unknown as BodyInit,
    });
  },

  // Entry and Exit Logs
  async listEntries(params?: {
    date?: string;
    gateId?: string;
    decision?: string;
    visitorType?: string;
    limit?: number;
    skip?: number;
  }): Promise<ApiEntryLog[]> {
    return apiClient<ApiEntryLog[]>('/api/guard/entries', {
      params,
    });
  },

  async checkOut(id: string): Promise<ApiEntryLog> {
    return apiClient<ApiEntryLog>(`/api/guard/entries/${id}/check-out`, {
      method: 'POST',
      body: {} as unknown as BodyInit,
    });
  },

  // Retrospective Manual Entry
  async createManualEntry(payload: {
    visitorName: string;
    visitorPhone?: string;
    purpose: string;
    residentId: string;
    flatId?: string;
    gateId: string;
    entryAt: string;
    manualEntryReason: string;
    additionalExplanation?: string;
  }): Promise<ApiEntryLog> {
    return apiClient<ApiEntryLog>('/api/guard/entries/manual', {
      method: 'POST',
      body: payload as unknown as BodyInit,
    });
  },

  // Walk-in Visitors
  async createWalkIn(payload: {
    visitorName: string;
    visitorPhone?: string;
    residentId: string;
    gateId: string;
    purpose?: string;
  }): Promise<ApiEntryLog> {
    return apiClient<ApiEntryLog>('/api/guard/walk-ins', {
      method: 'POST',
      body: payload as unknown as BodyInit,
    });
  },

  async listWalkIns(params?: { gateId?: string; decision?: string }): Promise<ApiEntryLog[]> {
    return apiClient<ApiEntryLog[]>('/api/guard/walk-ins', {
      params,
    });
  },

  // Recurring Staff Verification
  async listRecurringPasses(search?: string): Promise<ApiRecurringPass[]> {
    return apiClient<ApiRecurringPass[]>('/api/guard/recurring-passes', {
      params: { search },
    });
  },

  async verifyRecurringPass(id: string, gateId: string): Promise<{
    verified: boolean;
    pass: ApiRecurringPass;
    entry: ApiEntryLog;
    resident?: { fullName: string; phone?: string; flat?: string | null };
  }> {
    return apiClient(`/api/guard/recurring-passes/${id}/verify`, {
      method: 'POST',
      body: { gateId } as unknown as BodyInit,
    });
  },

  // Emergency SOS Alert Management
  async listSos(status?: string): Promise<ApiSosAlert[]> {
    return apiClient<ApiSosAlert[]>('/api/guard/sos', {
      params: { status },
    });
  },

  async acknowledgeSos(id: string): Promise<ApiSosAlert> {
    return apiClient<ApiSosAlert>(`/api/guard/sos/${id}/acknowledge`, {
      method: 'POST',
      body: {} as unknown as BodyInit,
    });
  },

  async resolveSos(id: string): Promise<ApiSosAlert> {
    return apiClient<ApiSosAlert>(`/api/guard/sos/${id}/resolve`, {
      method: 'POST',
      body: {} as unknown as BodyInit,
    });
  },
};
