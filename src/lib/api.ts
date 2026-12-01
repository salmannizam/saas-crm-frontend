import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import { ApiErrorResponse } from '@/types/common';
import { useAuthStore } from '@/stores/authStore';
import { useTenantStore } from '@/stores/tenantStore';

const configuredApiBaseUrl = process.env.NEXT_PUBLIC_API_URL;
if (process.env.NODE_ENV === 'production' && !configuredApiBaseUrl) {
  throw new Error('NEXT_PUBLIC_API_URL must be set to the production API URL when building the frontend');
}
if (process.env.NODE_ENV === 'production' && configuredApiBaseUrl) {
  let apiUrl: URL;
  try { apiUrl = new URL(configuredApiBaseUrl); } catch { throw new Error('NEXT_PUBLIC_API_URL must be a valid HTTPS URL'); }
  if (apiUrl.protocol !== 'https:' || apiUrl.username || apiUrl.password) {
    throw new Error('NEXT_PUBLIC_API_URL must use HTTPS and must not contain embedded credentials in production');
  }
}
const API_BASE_URL = configuredApiBaseUrl || 'http://localhost:3001/api/v1';

const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

// Authentication uses HttpOnly cookies; only the non-sensitive tenant selection is stored client-side.
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    if (typeof window !== 'undefined' && config.headers) {
      try {
        const emulationToken = sessionStorage.getItem('platform-emulation-token');
        const emulationTenantId = sessionStorage.getItem('platform-emulation-tenant');
        if (emulationToken && emulationTenantId) {
          config.headers['x-platform-emulation-mode'] = '1';
          config.headers['x-platform-emulation-token'] = emulationToken;
          config.headers['x-tenant-id'] = emulationTenantId;
          return config;
        }
        delete config.headers['x-platform-emulation-mode'];
        delete config.headers['x-platform-emulation-token'];
        const persisted = localStorage.getItem('active-company');
        const activeTenantId = persisted ? JSON.parse(persisted)?.state?.activeTenantId : null;
        if (activeTenantId) config.headers['x-tenant-id'] = activeTenantId;
        else delete config.headers['x-tenant-id'];
      } catch {
        delete config.headers['x-tenant-id'];
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: handle 401 with refresh
let isRefreshing = false;
let refreshSubscribers: ((error?: unknown) => void)[] = [];

function notifyRefreshSubscribers(error?: unknown) {
  refreshSubscribers.forEach((callback) => callback(error));
  refreshSubscribers = [];
}

function addRefreshSubscriber(callback: (error?: unknown) => void) {
  refreshSubscribers.push(callback);
}

function shouldAttemptRefresh(url?: string) {
  const path = (url || '').split('?')[0].replace(/^\//, '');
  const noRefresh = [
    'auth/login', 'auth/register', 'auth/password-reset', 'auth/password-reset/complete',
    'auth/email-verification/complete', 'auth/account/email/complete',
    'auth/select-tenant', 'auth/create-first-company',
  ];
  return !noRefresh.some((endpoint) => path === endpoint || path.endsWith(`/${endpoint}`));
}

export function getApiError(error: unknown, fallback = 'Request failed') {
  const apiError = (error as AxiosError<ApiErrorResponse>)?.response?.data;
  return {
    code: apiError?.code,
    message: typeof apiError?.message === 'string' ? apiError.message : Array.isArray(apiError?.message) ? apiError.message.join('. ') : fallback,
    details: apiError?.details,
  };
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    error.message = getApiError(error, error.message).message;
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    if (error.response?.status === 401 && typeof window !== 'undefined' && (originalRequest?.headers?.['x-platform-emulation-mode'] || originalRequest?.headers?.['x-platform-emulation-token'])) {
      sessionStorage.removeItem('platform-emulation-token');
      sessionStorage.removeItem('platform-emulation-tenant');
      sessionStorage.setItem('platform-emulation-expired', '1');
      window.dispatchEvent(new Event('platform-emulation-expired'));
      return Promise.reject(error);
    }

    if (error.response?.status === 401 && originalRequest && !originalRequest._retry && shouldAttemptRefresh(originalRequest.url)) {
      originalRequest._retry = true;
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          addRefreshSubscriber((refreshError) => {
            if (refreshError) {
              reject(refreshError);
              return;
            }
            resolve(api(originalRequest));
          });
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        // Refresh endpoint sets new access_token cookie automatically
        await axios.post(
          `${API_BASE_URL}/auth/refresh`,
          {},
          { withCredentials: true }
        );

        isRefreshing = false;
        notifyRefreshSubscribers();

        return api(originalRequest);
      } catch (refreshError) {
        isRefreshing = false;
        notifyRefreshSubscribers(refreshError);
        if (typeof window !== 'undefined') {
          useAuthStore.getState().logout();
          useTenantStore.getState().setActiveTenantId(null);
          // Reload after session expiry to discard cached data from the previous account.
          // eslint-disable-next-line @next/next/no-location-assign-relative-destination
          window.location.href = '/login';
        }
        
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default api;
