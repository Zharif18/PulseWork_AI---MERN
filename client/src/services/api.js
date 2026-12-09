const API_BASE = '/api/v1';

const getToken = () => localStorage.getItem('pw_token');

async function request(path, options = {}) {
  const token = getToken();
  const headers = { ...(options.headers || {}) };

  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = headers['Content-Type'] || 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || `Request failed with status ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const authApi = {
  signup: (payload) => request('/auth/signup', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) => request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  me: () => request('/auth/me'),
};

export const taskApi = {
  list: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.status && params.status !== 'All') qs.set('status', params.status);
    if (params.priority && params.priority !== 'All') qs.set('priority', params.priority);
    if (params.search) qs.set('search', params.search);
    const query = qs.toString();
    return request(`/tasks${query ? `?${query}` : ''}`);
  },
  create: (payload) => request('/tasks', { method: 'POST', body: JSON.stringify(payload) }),
  getById: (id) => request(`/tasks/${id}`),
  update: (id, payload) => request(`/tasks/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  remove: (id) => request(`/tasks/${id}`, { method: 'DELETE' }),
  uploadAttachment: (id, file) => {
    const formData = new FormData();
    formData.append('file', file);
    return request(`/tasks/${id}/attachments`, { method: 'POST', body: formData });
  },
  deleteAttachment: (id, attachmentId) =>
    request(`/tasks/${id}/attachments/${attachmentId}`, { method: 'DELETE' }),
  summarize: (id) => request(`/tasks/${id}/summarize`, { method: 'POST' }),
  ask: (id, question) =>
    request(`/tasks/${id}/ask`, { method: 'POST', body: JSON.stringify({ question }) }),
};

export const adminApi = {
  getUsers: (page = 1, limit = 10) => request(`/admin/users?page=${page}&limit=${limit}`),
  updateUserRole: (id, role) =>
    request(`/admin/users/${id}/role`, { method: 'PATCH', body: JSON.stringify({ role }) }),
};
