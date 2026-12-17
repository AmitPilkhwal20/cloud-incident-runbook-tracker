import mongoose from 'mongoose';

export const INCIDENT_SEVERITIES = ['SEV1', 'SEV2', 'SEV3', 'SEV4'];
export const INCIDENT_STATUSES = ['OPEN', 'INVESTIGATING', 'MITIGATED', 'RESOLVED'];
export const TIMELINE_TYPES = ['CREATED', 'STATUS_CHANGE', 'NOTE', 'RUNBOOK_LINKED'];

const timelineEventSchema = new mongoose.Schema(
  {
    message: {
      type: String,
      required: [true, 'Timeline message is required'],
      trim: true,
      maxlength: [500, 'Timeline message cannot exceed 500 characters'],
    },
    author: {
      type: String,
      trim: true,
      default: 'On-Call Engineer',
      maxlength: [60, 'Author name cannot exceed 60 characters'],
    },
    type: {
      type: String,
      enum: TIMELINE_TYPES,
      default: 'NOTE',
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

const incidentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Incident title is required'],
      trim: true,
      minlength: [4, 'Incident title must be at least 4 characters'],
      maxlength: [140, 'Incident title cannot exceed 140 characters'],
    },
    service: {
      type: String,
      required: [true, 'Affected service is required'],
      trim: true,
      maxlength: [60, 'Service name cannot exceed 60 characters'],
    },
    severity: {
      type: String,
      required: true,
      enum: {
        values: INCIDENT_SEVERITIES,
        message: 'Severity must be one of SEV1, SEV2, SEV3, SEV4',
      },
      default: 'SEV3',
    },
    status: {
      type: String,
      required: true,
      enum: {
        values: INCIDENT_STATUSES,
        message: 'Status must be one of OPEN, INVESTIGATING, MITIGATED, RESOLVED',
      },
      default: 'OPEN',
    },
    summary: {
      type: String,
      required: [true, 'Incident summary is required'],
      trim: true,
      maxlength: [1000, 'Summary cannot exceed 1000 characters'],
    },
    rootCause: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1000, 'Root cause cannot exceed 1000 characters'],
    },
    resolutionNotes: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1000, 'Resolution notes cannot exceed 1000 characters'],
    },
    assignee: {
      type: String,
      trim: true,
      default: 'Unassigned',
      maxlength: [60, 'Assignee cannot exceed 60 characters'],
    },
    runbook: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Runbook',
      default: null,
    },
    timeline: {
      type: [timelineEventSchema],
      default: [],
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

incidentSchema.index({ status: 1, severity: 1, createdAt: -1 });
incidentSchema.index({ service: 1 });

export const Incident = mongoose.model('Incident', incidentSchema);
