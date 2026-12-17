import mongoose from 'mongoose';

export const RUNBOOK_CATEGORIES = [
  'Database',
  'Kubernetes',
  'Networking',
  'CI/CD',
  'Auth',
  'Storage',
  'General',
];

const runbookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Runbook title is required'],
      trim: true,
      minlength: [3, 'Runbook title must be at least 3 characters'],
      maxlength: [120, 'Runbook title cannot exceed 120 characters'],
    },
    service: {
      type: String,
      required: [true, 'Service name is required'],
      trim: true,
      maxlength: [60, 'Service name cannot exceed 60 characters'],
    },
    category: {
      type: String,
      enum: {
        values: RUNBOOK_CATEGORIES,
        message: 'Invalid runbook category',
      },
      default: 'General',
    },
    summary: {
      type: String,
      required: [true, 'Runbook summary is required'],
      trim: true,
      maxlength: [500, 'Runbook summary cannot exceed 500 characters'],
    },
    steps: {
      type: [
        {
          type: String,
          trim: true,
          required: true,
        },
      ],
      validate: [
        {
          validator: (arr) => Array.isArray(arr) && arr.filter((s) => s.trim().length > 0).length >= 1,
          message: 'Runbook must contain at least one actionable step',
        },
        {
          validator: (arr) => !Array.isArray(arr) || arr.length <= 25,
          message: 'Runbook cannot exceed 25 steps',
        },
      ],
    },
    tags: {
      type: [
        {
          type: String,
          trim: true,
          lowercase: true,
        },
      ],
      default: [],
    },
    owner: {
      type: String,
      required: [true, 'Runbook owner is required'],
      trim: true,
      maxlength: [60, 'Owner name cannot exceed 60 characters'],
    },
  },
  {
    timestamps: true,
  }
);

runbookSchema.index({ service: 1, category: 1 });
runbookSchema.index({ title: 'text', service: 'text', summary: 'text' });

export const Runbook = mongoose.model('Runbook', runbookSchema);
