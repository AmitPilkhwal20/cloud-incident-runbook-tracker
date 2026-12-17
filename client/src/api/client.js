const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(message, status, code, details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

/**
 * Perform a JSON API request and unwrap the `{ success, data }` envelope.
 */
export async function requestJson(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok || !payload?.success) {
    const errInfo = payload?.error || {};
    throw new ApiError(
      errInfo.message || `Request failed with status ${response.status}`,
      response.status,
      errInfo.code || 'REQUEST_FAILED',
      errInfo.details || null
    );
  }

  return payload.data;
}
