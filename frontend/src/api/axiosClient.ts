import axios from 'axios';
import type { InternalAxiosRequestConfig } from 'axios';

import type { AuthData } from '../types';

export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1';
const api = axios.create({ baseURL: API_BASE_URL });
const refreshApi = axios.create({ baseURL: API_BASE_URL });

type RetryableConfig = InternalAxiosRequestConfig & { _retry?: boolean };

// Shared in-flight refresh promise so concurrent 401 responses trigger only one /auth/refresh call.
let refreshRequest: Promise<string> | null = null;

function clearSession() {
  localStorage.removeItem('token');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('user');
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const config = error.config as RetryableConfig | undefined;
    const url = config?.url ?? '';
    const isAuthRequest = ['/auth/login', '/auth/register', '/auth/refresh'].some((path) => url.includes(path));

    // Skip refresh on auth endpoints or requests already retried once to prevent infinite loops.
    if (error.response?.status !== 401 || !config || isAuthRequest || config._retry) {
      return Promise.reject(error);
    }

    const refreshToken = localStorage.getItem('refreshToken');
    if (!refreshToken) {
      clearSession();
      window.location.href = '/login';
      return Promise.reject(error);
    }

    config._retry = true;
    if (!refreshRequest) {
      refreshRequest = refreshApi
        .post<Pick<AuthData, 'accessToken' | 'refreshToken'>>('/auth/refresh', { refreshToken })
        .then(({ data }) => {
          localStorage.setItem('token', data.accessToken);
          localStorage.setItem('refreshToken', data.refreshToken);
          return data.accessToken;
        })
        .catch((refreshError: unknown) => {
          clearSession();
          window.location.href = '/login';
          throw refreshError;
        })
        .finally(() => {
          refreshRequest = null;
        });
    }

    return refreshRequest.then((accessToken) => {
      config.headers.Authorization = `Bearer ${accessToken}`;
      return api.request(config);
    });
  },
);

export default api;
