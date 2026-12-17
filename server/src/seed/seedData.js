import { fileURLToPath } from 'node:url';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { Runbook } from '../models/Runbook.js';
import { Incident } from '../models/Incident.js';

const SAMPLE_RUNBOOKS = [
  {
    title: 'PostgreSQL Connection Pool Exhaustion Recovery',
    service: 'billing-api',
    category: 'Database',
    summary:
      'Mitigate sudden PgBouncer / connection pool saturation during traffic spikes without dropping active checkout requests.',
    steps: [
      'Inspect active vs idle connections using pg_stat_activity and PgBouncer SHOW POOLS.',
      'Check recent deployments or slow-query alerts in APM for unindexed queries holding locks.',
      'Temporarily terminate idle-in-transaction sessions older than 60 seconds.',
      'Scale read replicas or increase PgBouncer default_pool_size within RDS max_connections limits.',
      'Verify error rate on /api/v1/charges drops below 0.5% for 10 consecutive minutes.',
    ],
    tags: ['postgres', 'pgbouncer', 'latency', 'sev1'],
    owner: 'Platform SRE',
  },
  {
    title: 'Kubernetes CrashLoopBackOff Pod Triage',
    service: 'auth-gateway',
    category: 'Kubernetes',
    summary:
      'Diagnose and recover pods failing readiness or OOMKilled after a configuration or container rollout.',
    steps: [
      'Run kubectl describe pod and kubectl logs --previous to inspect exit code (e.g. 137 OOMKilled).',
      'Compare latest ConfigMap/Secret checksums against the previous stable ReplicaSet.',
      'If caused by a faulty rollout, execute kubectl rollout undo deployment/auth-gateway.',
      'Confirm all pods reach Ready 1/1 and synthetic login checks pass.',
    ],
    tags: ['k8s', 'oomkill', 'rollback'],
    owner: 'Core Infra',
  },
  {
    title: 'CDN & Edge TLS Certificate Renewal Check',
    service: 'edge-proxy',
    category: 'Networking',
    summary:
      'Resolve TLS handshake failures or expired edge certificates across ingress load balancers.',
    steps: [
      'Verify certificate expiration and SAN coverage via openssl s_client -connect.',
      'Check cert-manager CertificateRequest and ACME challenge logs.',
      'Force secret reload on ingress controller pods if renewed secret is not mounted.',
      'Validate HTTPS 200 response from multiple regions.',
    ],
    tags: ['tls', 'ingress', 'cert-manager'],
    owner: 'Network Ops',
  },
];

export async function seedDatabaseIfEmpty() {
  const existingCount = await Runbook.countDocuments();
  if (existingCount > 0) {
    return { seeded: false, runbooks: existingCount, incidents: await Incident.countDocuments() };
  }

  const runbooks = await Runbook.insertMany(SAMPLE_RUNBOOKS);
  const now = Date.now();

  const sampleIncidents = [
    {
      title: 'Elevated 504 timeouts on /checkout endpoints',
      service: 'billing-api',
      severity: 'SEV1',
      status: 'INVESTIGATING',
      summary:
        'P99 latency jumped from 180ms to 4.8s across eu-west-1 pods after batch invoice job started.',
      rootCause: 'Long-running batch query saturating primary DB pool.',
      assignee: 'Amit Pilkhwal',
      runbook: runbooks[0]._id,
      timeline: [
        {
          message: 'Incident created with severity SEV1',
          author: 'AlertManager',
          type: 'CREATED',
          createdAt: new Date(now - 55 * 60 * 1000),
        },
        {
          message: 'Linked runbook "PostgreSQL Connection Pool Exhaustion Recovery"',
          author: 'Amit Pilkhwal',
          type: 'RUNBOOK_LINKED',
          createdAt: new Date(now - 48 * 60 * 1000),
        },
        {
          message: 'Status changed from OPEN to INVESTIGATING',
          author: 'Amit Pilkhwal',
          type: 'STATUS_CHANGE',
          createdAt: new Date(now - 45 * 60 * 1000),
        },
      ],
    },
    {
      title: 'auth-gateway pods restarting with exit code 137',
      service: 'auth-gateway',
      severity: 'SEV2',
      status: 'MITIGATED',
      summary:
        'Two replicas entered CrashLoopBackOff following JWT key cache preloading update.',
      rootCause: 'Memory limit 256Mi too low for JWKS cache warmup.',
      resolutionNotes: 'Rolled back deployment to v2.14.3 and raised memory limit to 512Mi in PR.',
      assignee: 'Riya Verma',
      runbook: runbooks[1]._id,
      timeline: [
        {
          message: 'Incident created with severity SEV2',
          author: 'Riya Verma',
          type: 'CREATED',
          createdAt: new Date(now - 140 * 60 * 1000),
        },
        {
          message: 'Status changed from OPEN to MITIGATED',
          author: 'Riya Verma',
          type: 'STATUS_CHANGE',
          createdAt: new Date(now - 110 * 60 * 1000),
        },
      ],
    },
    {
      title: 'Staging webhook TLS handshake warning',
      service: 'edge-proxy',
      severity: 'SEV3',
      status: 'RESOLVED',
      summary: 'Staging webhook receiver reported an expiring intermediate TLS cert.',
      rootCause: 'cert-manager HTTP-01 solver blocked by stale WAF rule.',
      resolutionNotes: 'Allowlisted ACME challenge path and verified certificate renewal.',
      assignee: 'DevOps Bot',
      runbook: runbooks[2]._id,
      createdAt: new Date(now - 240 * 60 * 1000),
      resolvedAt: new Date(now - 195 * 60 * 1000),
      timeline: [
        {
          message: 'Incident created with severity SEV3',
          author: 'DevOps Bot',
          type: 'CREATED',
          createdAt: new Date(now - 240 * 60 * 1000),
        },
        {
          message: 'Status changed from OPEN to RESOLVED',
          author: 'DevOps Bot',
          type: 'STATUS_CHANGE',
          createdAt: new Date(now - 195 * 60 * 1000),
        },
      ],
    },
  ];

  const incidents = await Incident.insertMany(sampleIncidents);
  return { seeded: true, runbooks: runbooks.length, incidents: incidents.length };
}

async function runCliSeed() {
  try {
    await connectDatabase();
    const result = await seedDatabaseIfEmpty();
    if (result.seeded) {
      console.log(`Seeded ${result.runbooks} runbooks and ${result.incidents} incidents.`);
    } else {
      console.log(
        `Database already contains ${result.runbooks} runbooks and ${result.incidents} incidents. Skipping seed.`
      );
    }
    await disconnectDatabase();
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exit(1);
  }
}

const isDirectExecution = process.argv[1] === fileURLToPath(import.meta.url);
if (isDirectExecution) {
  runCliSeed();
}
