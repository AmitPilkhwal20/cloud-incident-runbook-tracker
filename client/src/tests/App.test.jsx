import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App.jsx';

const MOCK_RUNBOOKS = [
  {
    _id: 'rb1',
    title: 'PostgreSQL Pool Recovery',
    service: 'billing-api',
    category: 'Database',
    summary: 'Mitigate DB pool saturation',
    steps: ['Check pg_stat_activity', 'Scale pool'],
    tags: ['postgres'],
    owner: 'Platform SRE',
  },
];

const MOCK_INCIDENTS = [
  {
    _id: 'inc1',
    title: 'Elevated 504 timeouts on /checkout',
    service: 'billing-api',
    severity: 'SEV1',
    status: 'INVESTIGATING',
    summary: 'High latency across eu-west-1',
    assignee: 'Amit Pilkhwal',
    runbook: MOCK_RUNBOOKS[0],
    timeline: [],
    updatedAt: new Date().toISOString(),
  },
];

const MOCK_STATS = {
  total: 1,
  active: 1,
  resolved: 0,
  criticalActive: 1,
  avgResolutionMinutes: 35,
};

function mockFetchImplementation(url, options = {}) {
  const path = String(url);
  if (path.includes('/api/health')) {
    return Promise.resolve({
      ok: true,
      json: async () => ({
        success: true,
        data: { status: 'ok', database: { state: 'connected', mode: 'in-memory' } },
      }),
    });
  }
  if (path.includes('/api/incidents/stats')) {
    return Promise.resolve({
      ok: true,
      json: async () => ({ success: true, data: MOCK_STATS }),
    });
  }
  if (path.includes('/api/incidents') && options.method === 'POST') {
    const body = JSON.parse(options.body);
    return Promise.resolve({
      ok: true,
      json: async () => ({
        success: true,
        data: { _id: 'inc2', ...body, timeline: [], updatedAt: new Date().toISOString() },
      }),
    });
  }
  if (path.includes('/api/incidents')) {
    return Promise.resolve({
      ok: true,
      json: async () => ({ success: true, data: MOCK_INCIDENTS }),
    });
  }
  if (path.includes('/api/runbooks')) {
    return Promise.resolve({
      ok: true,
      json: async () => ({ success: true, data: MOCK_RUNBOOKS }),
    });
  }
  return Promise.reject(new Error(`Unexpected URL: ${path}`));
}

describe('OpsPulse App', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn(mockFetchImplementation));
  });

  it('loads dashboard stats, renders incidents, and switches to runbooks tab', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByText('Elevated 504 timeouts on /checkout')).toBeInTheDocument();
    expect(screen.getByText('DB Connected (in-memory)')).toBeInTheDocument();
    expect(screen.getByText('35m')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /runbooks/i }));
    expect(await screen.findByText('PostgreSQL Pool Recovery')).toBeInTheDocument();
  });

  it('validates incident creation form and submits valid payload', async () => {
    const user = userEvent.setup();
    render(<App />);

    await screen.findByText('Elevated 504 timeouts on /checkout');
    await user.click(screen.getByRole('button', { name: /new incident/i }));

    await user.click(screen.getByRole('button', { name: /create incident/i }));
    expect(screen.getByText('Title must be at least 4 characters.')).toBeInTheDocument();
    expect(screen.getByText('Affected service name is required.')).toBeInTheDocument();

    await user.type(screen.getByLabelText(/incident title/i), 'Redis OOM Alert');
    await user.type(screen.getByLabelText(/affected service/i), 'session-store');
    await user.type(screen.getByLabelText(/impact & symptoms summary/i), 'Memory usage hit 98%');

    await user.click(screen.getByRole('button', { name: /create incident/i }));

    await waitFor(() => {
      const postCall = fetch.mock.calls.find(
        ([url, opts]) => String(url).includes('/api/incidents') && opts?.method === 'POST'
      );
      expect(postCall).toBeDefined();
      expect(JSON.parse(postCall[1].body)).toMatchObject({
        title: 'Redis OOM Alert',
        service: 'session-store',
        summary: 'Memory usage hit 98%',
      });
    });
  });
});
