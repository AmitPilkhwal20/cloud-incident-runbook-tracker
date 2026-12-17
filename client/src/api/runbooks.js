import { requestJson } from './client.js';

export function fetchRunbooks(filters = {}) {
  const search = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '' && value !== 'ALL') {
      search.set(key, String(value).trim());
    }
  });
  const qs = search.toString();
  return requestJson(`/api/runbooks${qs ? `?${qs}` : ''}`);
}

export function createRunbook(payload) {
  return requestJson('/api/runbooks', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateRunbook(id, payload) {
  return requestJson(`/api/runbooks/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function deleteRunbook(id) {
  return requestJson(`/api/runbooks/${id}`, {
    method: 'DELETE',
  });
}
