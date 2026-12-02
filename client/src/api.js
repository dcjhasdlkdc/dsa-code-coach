const BASE = import.meta.env.VITE_API_URL || '/api';

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail = data.details?.map((d) => `${d.path}: ${d.message}`).join(', ');
    throw new Error(detail || data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  health: () => request('/health'),
  analyze: (payload) => request('/analyze', { method: 'POST', body: JSON.stringify(payload) }),
  profile: (platform, handle) => request(`/profile/${platform}/${encodeURIComponent(handle)}`),
  recommendations: ({ platform, handle, count = 10, tag }) => {
    const qs = new URLSearchParams({ platform, handle, count });
    if (tag) qs.set('tag', tag);
    return request(`/recommendations?${qs}`);
  },
  history: (userId) => request(`/history${userId ? `?userId=${encodeURIComponent(userId)}` : ''}`),
  historyStats: (userId) => request(`/history/stats${userId ? `?userId=${encodeURIComponent(userId)}` : ''}`),
  codeforcesSource: (contestId, submissionId) => request(`/submissions/codeforces/${contestId}/${submissionId}`),
  leetcodeSource: (submissionId) => request(`/submissions/leetcode/${submissionId}`),
  analysis: (id) => request(`/history/${id}`),
  deleteAnalysis: (id) => request(`/history/${id}`, { method: 'DELETE' }),
};
