// Thin API client. In dev, Vite proxies /api → backend (see vite.config.js).
// In production set VITE_API_BASE to the deployed backend origin.
const BASE = import.meta.env.VITE_API_BASE ?? '';

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  let body = null;
  const text = await res.text();
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = { error: text };
    }
  }

  if (!res.ok) {
    const message = body?.detail || body?.error || `Request failed (${res.status})`;
    throw new Error(message);
  }

  return body;
}

export const api = {
  health: () => request('/api/health'),
  getActivity: () => request('/api/activity'),
  generate: (payload) =>
    request('/api/standup/generate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getHistory: () => request('/api/history'),
  deleteHistoryItem: (id) => request(`/api/history/${id}`, { method: 'DELETE' }),
  clearHistory: () => request('/api/history', { method: 'DELETE' }),
};
