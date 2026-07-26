/**
 * axiosClient.ts — Replaces Angular authInterceptor
 *
 * Attaches Authorization: Bearer <token> automatically to all requests
 * targeting Node B Gateway (http://localhost:8080). Token is read from
 * sessionStorage on every request — no stale closure risk.
 */
import axios from 'axios';
import { getToken } from '../services/authService';

const NODE_B_ORIGIN = 'http://localhost:8080';

const apiClient = axios.create();

apiClient.interceptors.request.use((config) => {
  const token = getToken();
  if (token && config.url?.startsWith(NODE_B_ORIGIN)) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default apiClient;
