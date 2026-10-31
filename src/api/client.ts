/**
 * Centralized API Client for ATITHI
 * Handles base URL, cookies, CSRF token lifecycle, and error normalization.
 */

import { Capacitor } from '@capacitor/core';

export class ApiClientError extends Error {
  public statusCode: number;
  public details?: unknown;

  constructor(statusCode: number, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiClientError';
    this.statusCode = statusCode;
    this.details = details;
  }
}

const BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

let memoryCsrfToken: string | null = null;
let csrfFetchingPromise: Promise<string> | null = null;

/**
 * Fetches and caches a fresh CSRF token from the server
 */
export async function fetchCsrfToken(): Promise<string> {
  if (csrfFetchingPromise) {
    return csrfFetchingPromise;
  }

  csrfFetchingPromise = (async () => {
    try {
      const res = await fetch(`${BASE_URL}/api/csrf-token`, {
        method: 'GET',
        credentials: 'include',
      });

      if (!res.ok) {
        throw new ApiClientError(res.status, `Failed to fetch CSRF token (${res.status})`);
      }

      const data = await res.json();
      memoryCsrfToken = data.csrfToken;
      return memoryCsrfToken as string;
    } catch (err: unknown) {
      if (err instanceof ApiClientError) {
        throw err;
      }
      const message = err instanceof Error ? err.message : 'Network error fetching CSRF token';
      throw new ApiClientError(0, message);
    } finally {
      csrfFetchingPromise = null;
    }
  })();

  return csrfFetchingPromise;
}

export function clearCsrfTokenCache() {
  memoryCsrfToken = null;
}

interface RequestOptions extends RequestInit {
  params?: Record<string, string | number | boolean | undefined | null>;
  timeoutMs?: number;
}

export async function apiClient<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const isStateChanging = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method);

  // Construct URL with query parameters
  let url = `${BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
  if (options.params) {
    const searchParams = new URLSearchParams();
    for (const [k, v] of Object.entries(options.params)) {
      if (v !== undefined && v !== null && v !== '') {
        searchParams.append(k, String(v));
      }
    }
    const queryString = searchParams.toString();
    if (queryString) {
      url += (url.includes('?') ? '&' : '?') + queryString;
    }
  }

  const headers = new Headers(options.headers || {});
  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json');
  }

  // Ensure JSON content-type if body is an object
  if (options.body && typeof options.body === 'object' && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
    options.body = JSON.stringify(options.body);
  }

  const timeoutMs = options.timeoutMs || 15000;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    // Attach CSRF token on state-changing requests
    if (isStateChanging) {
      if (!memoryCsrfToken) {
        memoryCsrfToken = await fetchCsrfToken();
      }
      headers.set('x-csrf-token', memoryCsrfToken);
    }

    const res = await fetch(url, {
      ...options,
      headers,
      credentials: 'include',
      signal: controller.signal,
    });

    clearTimeout(timer);

    // If 403 Forbidden due to invalid/expired CSRF token, retry once with a fresh token
    if (res.status === 403 && isStateChanging) {
      const cloned = res.clone();
      try {
        const errJson = await cloned.json();
        if (errJson?.error?.toLowerCase().includes('csrf')) {
          clearCsrfTokenCache();
          const freshToken = await fetchCsrfToken();
          headers.set('x-csrf-token', freshToken);

          const retryRes = await fetch(url, {
            ...options,
            headers,
            credentials: 'include',
          });

          return handleResponse<T>(retryRes);
        }
      } catch {
        // Fall through to regular error handler if json parsing fails
      }
    }

    return handleResponse<T>(res);
  } catch (err: unknown) {
    clearTimeout(timer);
    if (err instanceof ApiClientError) {
      throw err;
    }
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiClientError(408, 'Request timed out. Please check your connection.');
    }
    if (Capacitor.isNativePlatform() && !BASE_URL) {
      throw new ApiClientError(
        0,
        'Cannot reach backend: VITE_API_BASE_URL is not set for native Android. Ensure the backend endpoint is configured or forward via ADB reverse (tcp:3001 tcp:3001).'
      );
    }
    const message = err instanceof Error ? err.message : 'Network error. Please try again.';
    throw new ApiClientError(0, message);
  }
}

async function handleResponse<T>(res: Response): Promise<T> {
  const contentType = res.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');

  if (!res.ok) {
    let errorMsg = `Request failed with status ${res.status}`;
    let details: unknown = undefined;

    if (isJson) {
      try {
        const body = await res.json();
        errorMsg = body.error || body.message || errorMsg;
        details = body;
      } catch {
        // Ignore JSON parse failure on error body
      }
    } else {
      const text = await res.text();
      if (text) errorMsg = text;
    }

    throw new ApiClientError(res.status, errorMsg, details);
  }

  if (res.status === 204) {
    return {} as T;
  }

  if (isJson) {
    const json = await res.json();
    // Backend standard wraps responses in { success: true, data: ... }
    if (json && typeof json === 'object' && 'data' in json && json.success === true) {
      return json.data as T;
    }
    return json as T;
  }

  return (await res.text()) as unknown as T;
}
