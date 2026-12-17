import { requestJson } from './client.js';

function buildQuery(params) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '' && value !== 'ALL') {
      search.set(key, String(value).trim());
    }
  });
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

export function fetchHealth() {
  return requestJson('/api/health');
}

export function fetchIncidentStats() {
  return requestJson('/api/incidents/stats');
}

export function fetchIncidents(filters = {}) {
  return requestJson(`/api/incidents${buildQuery(filters)}`);
}

export function fetchIncidentById(id) {
  return requestJson(`/api/incidents/${id}`);
}

export function createIncident(payload) {
  return requestJson('/api/incidents', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateIncident(id, payload) {
  return requestJson(`/api/incidents/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function addTimelineNote(id, payload) {
  return requestJson(`/api/incidents/${id}/timeline`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function deleteIncident(id) {
  return requestJson(`/api/incidents/${id}`, {
    method: 'DELETE',
  });
}
