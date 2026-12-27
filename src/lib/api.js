export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL || 'https://api.theviraag.com'
).replace(/\/$/, '');

export const TOKEN_KEY = 'viraag_admin_token';
export const ADMIN_KEY = 'viraag_admin_user';

export function getStoredToken() {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function getStoredAdmin() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(ADMIN_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveAuthSession(token, admin) {
  if (typeof window === 'undefined') return;
  if (token) window.localStorage.setItem(TOKEN_KEY, token);
  if (admin) window.localStorage.setItem(ADMIN_KEY, JSON.stringify(admin));
}

export function clearAuthSession() {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(ADMIN_KEY);
}

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

async function request(path, { method = 'GET', body, params, timeoutMs = 8000 } = {}) {
  const url = new URL(`${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`);
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') {
        url.searchParams.set(k, String(v));
      }
    });
  }

  const headers = { 'Content-Type': 'application/json' };
  const token = getStoredToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let res;
  try {
    res = await fetch(url.toString(), {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new ApiError('Backend request timed out. Make sure the API server is running.', 408, null);
    }
    throw new ApiError('Cannot reach backend server. Check that it is running.', 0, null);
  } finally {
    clearTimeout(timer);
  }

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    const message =
      data?.message || data?.error || `Request failed with status ${res.status}`;
    throw new ApiError(message, res.status, data);
  }

  return data;
}

/**
 * Expected Node.js + MongoDB backend endpoints.
 * Update paths here once you share your backend routes.
 */
export const adminAuthApi = {
  login: (email, password) =>
    request('/api/admin/auth/login', {
      method: 'POST',
      body: { email, password },
    }),
  me: () => request('/api/admin/auth/me'),
  logout: () =>
    request('/api/admin/auth/logout', { method: 'POST' }).catch(() => null),
};

export const dashboardApi = {
  getSummary: () => request('/api/admin/dashboard'),
};

export const usersApi = {
  list: ({ q = '', status = 'all', page = 1, limit = 20 } = {}) =>
    request('/api/admin/users', { params: { q, status, page, limit } }),
  update: (id, payload) =>
    request(`/api/admin/users/${id}`, { method: 'PATCH', body: payload }),
  remove: (id) =>
    request(`/api/admin/users/${id}`, { method: 'DELETE' }),
};

export const verificationsApi = {
  list: () => request('/api/admin/verifications'),
  review: (id, status, note) =>
    request(`/api/admin/verifications/${id}`, {
      method: 'PATCH',
      body: { status, note },
    }),
};

export const reportsApi = {
  list: () => request('/api/admin/reports'),
  act: (id, action) =>
    request(`/api/admin/reports/${id}`, {
      method: 'PATCH',
      body: { action },
    }),
};

export const callsApi = {
  list: ({ page = 1, limit = 50 } = {}) =>
    request('/api/admin/calls', { params: { page, limit } }),
};

export const packagesApi = {
  list: () => request('/api/admin/packages'),
  create: (payload) =>
    request('/api/admin/packages', { method: 'POST', body: payload }),
  update: (id, payload) =>
    request(`/api/admin/packages/${id}`, { method: 'PATCH', body: payload }),
  remove: (id) => request(`/api/admin/packages/${id}`, { method: 'DELETE' }),
};

export const earningsApi = {
  getSummary: (range = 'all') =>
    request('/api/admin/earnings', { params: { range } }),
  recordTransaction: (payload) =>
    request('/api/admin/earnings/transactions', { method: 'POST', body: payload }),
  updateStatus: (id, status) =>
    request(`/api/admin/earnings/transactions/${id}`, {
      method: 'PATCH',
      body: { status },
    }),
};

export const adminsApi = {
  list: () => request('/api/admin/team'),
  create: (payload) =>
    request('/api/admin/team', { method: 'POST', body: payload }),
  update: (id, payload) =>
    request(`/api/admin/team/${id}`, { method: 'PATCH', body: payload }),
  remove: (id) => request(`/api/admin/team/${id}`, { method: 'DELETE' }),
};

export const settingsApi = {
  get: () => request('/api/admin/settings'),
  update: (payload) =>
    request('/api/admin/settings', { method: 'PATCH', body: payload }),
};

export const leadsApi = {
  list: ({ q = '', status = 'all', type = 'all', page = 1, limit = 50 } = {}) =>
    request('/api/admin/leads', { params: { q, status, type, page, limit } }),
  update: (id, payload) =>
    request(`/api/admin/leads/${id}`, { method: 'PATCH', body: payload }),
  remove: (id) =>
    request(`/api/admin/leads/${id}`, { method: 'DELETE' }),
};
