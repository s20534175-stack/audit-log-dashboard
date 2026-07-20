const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

async function handleResponse(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok && res.status !== 207) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data;
}

export function fetchLogs(params) {
  const query = new URLSearchParams(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== null)
  ).toString();
  return fetch(`${API_BASE_URL}/logs?${query}`).then(handleResponse);
}

export function fetchStats(params) {
  const query = new URLSearchParams(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== null)
  ).toString();
  return fetch(`${API_BASE_URL}/logs/stats?${query}`).then(handleResponse);
}

export function fetchFacets() {
  return fetch(`${API_BASE_URL}/logs/facets`).then(handleResponse);
}

export function bulkUploadLogs(logs) {
  return fetch(`${API_BASE_URL}/logs/bulk`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ logs }),
  }).then(handleResponse);
}
