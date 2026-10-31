import { apiClient, clearCsrfTokenCache } from './client';
import type { ApiUser } from './types';

export const authApi = {
  async login(usernameOrEmail: string, password: string): Promise<ApiUser> {
    const isEmail = usernameOrEmail.includes('@');
    const body = isEmail
      ? { email: usernameOrEmail, password }
      : { username: usernameOrEmail, password };

    const data = await apiClient<{ user: ApiUser }>('/api/auth/login', {
      method: 'POST',
      body: body as unknown as BodyInit,
    });
    return data.user;
  },

  async me(): Promise<ApiUser> {
    const data = await apiClient<{ user: ApiUser }>('/api/auth/me', {
      method: 'GET',
    });
    return data.user;
  },

  async logout(): Promise<void> {
    try {
      await apiClient('/api/auth/logout', {
        method: 'POST',
        body: {} as unknown as BodyInit,
      });
    } finally {
      clearCsrfTokenCache();
    }
  },
};
