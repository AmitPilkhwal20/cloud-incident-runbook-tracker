import mongoose from 'mongoose';
import { Incident } from '../models/Incident.js';
import { Runbook } from '../models/Runbook.js';
import { AppError } from '../utils/AppError.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function resolveRunbookReference(runbookId) {
  if (runbookId === undefined) {
    return undefined;
  }
  if (runbookId === null || runbookId === '') {
    return null;
  }
  if (!mongoose.Types.ObjectId.isValid(runbookId)) {
    throw new AppError('Invalid runbook ID format', 400, 'INVALID_RUNBOOK_ID');
  }
  const existing = await Runbook.findById(runbookId).select('_id title').lean();
  if (!existing) {
    throw new AppError('Referenced runbook does not exist', 404, 'RUNBOOK_NOT_FOUND');
  }
  return existing;
}

export async function getIncidentStats(_req, res, next) {
  try {
    const [summary] = await Incident.aggregate([
      {
        $facet: {
          totals: [
            {
              $group: {
                _id: null,
                total: { $sum: 1 },
                active: {
                  $sum: { $cond: [{ $ne: ['$status', 'RESOLVED'] }, 1, 0] },
                },
                resolved: {
                  $sum: { $cond: [{ $eq: ['$status', 'RESOLVED'] }, 1, 0] },
                },
                criticalActive: {
                  $sum: {
                    $cond: [
                      {
                        $and: [
                          { $ne: ['$status', 'RESOLVED'] },
                          { $in: ['$severity', ['SEV1', 'SEV2']] },
                        ],
                      },
                      1,
                      0,
                    ],
                  },
                },
              },
            },
          ],
          resolutionTime: [
            {
              $match: {
                status: 'RESOLVED',
                resolvedAt: { $ne: null },
              },
            },
            {
              $project: {
                minutes: {
                  $divide: [{ $subtract: ['$resolvedAt', '$createdAt'] }, 60000],
                },
              },
            },
            {
              $group: {
                _id: null,
                avgMinutes: { $avg: '$minutes' },
              },
            },
          ],
          byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
          bySeverity: [{ $group: { _id: '$severity', count: { $sum: 1 } } }],
        },
      },
    ]);

    const totals = summary?.totals?.[0] || {
      total: 0,
      active: 0,
      resolved: 0,
      criticalActive: 0,
    };
    const avgMinutesRaw = summary?.resolutionTime?.[0]?.avgMinutes;

    const toCountMap = (items) =>
      items.reduce((acc, item) => {
        acc[item._id] = item.count;
        return acc;
      }, {});

    res.json({
      success: true,
      data: {
        total: totals.total,
        active: totals.active,
        resolved: totals.resolved,
        criticalActive: totals.criticalActive,
        avgResolutionMinutes:
          typeof avgMinutesRaw === 'number' ? Math.round(avgMinutesRaw) : null,
        byStatus: toCountMap(summary?.byStatus || []),
        bySeverity: toCountMap(summary?.bySeverity || []),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function listIncidents(req, res, next) {
  try {
    const { status, severity, service, q } = req.query;
    const filter = {};

    if (status && status !== 'ALL') {
      filter.status = status;
    }
    if (severity && severity !== 'ALL') {
      filter.severity = severity;
    }
    if (service && service.trim()) {
      filter.service = { $regex: escapeRegex(service.trim()), $options: 'i' };
    }
    if (q && q.trim()) {
      const pattern = escapeRegex(q.trim());
      filter.$or = [
        { title: { $regex: pattern, $options: 'i' } },
        { service: { $regex: pattern, $options: 'i' } },
        { summary: { $regex: pattern, $options: 'i' } },
        { assignee: { $regex: pattern, $options: 'i' } },
      ];
    }

    const incidents = await Incident.find(filter)
      .populate('runbook', 'title service category')
      .sort({ createdAt: -1 })
      .lean();

    res.json({ success: true, data: incidents });
  } catch (err) {
    next(err);
  }
}

export async function getIncidentById(req, res, next) {
  try {
    const incident = await Incident.findById(req.params.id).populate('runbook').lean();
    if (!incident) {
      throw new AppError('Incident not found', 404, 'INCIDENT_NOT_FOUND');
    }
    res.json({ success: true, data: incident });
  } catch (err) {
    next(err);
  }
}

export async function createIncident(req, res, next) {
  try {
    const {
      title,
      service,
      severity = 'SEV3',
      status = 'OPEN',
      summary,
      rootCause = '',
      resolutionNotes = '',
      assignee = 'Unassigned',
      runbook,
    } = req.body;

    const resolvedRunbook = await resolveRunbookReference(runbook);

    const timeline = [
      {
        message: `Incident created with severity ${severity}`,
        author: assignee?.trim() || 'On-Call Engineer',
        type: 'CREATED',
      },
    ];

    if (resolvedRunbook) {
      timeline.push({
        message: `Linked runbook "${resolvedRunbook.title}"`,
        author: assignee?.trim() || 'On-Call Engineer',
        type: 'RUNBOOK_LINKED',
      });
    }

    const incident = await Incident.create({
      title,
      service,
      severity,
      status,
      summary,
      rootCause,
      resolutionNotes,
      assignee: assignee?.trim() || 'Unassigned',
      runbook: resolvedRunbook ? resolvedRunbook._id : null,
      resolvedAt: status === 'RESOLVED' ? new Date() : null,
      timeline,
    });

    const populated = await Incident.findById(incident._id).populate('runbook').lean();
    res.status(201).json({ success: true, data: populated });
  } catch (err) {
    next(err);
  }
}

export async function updateIncident(req, res, next) {
  try {
    const incident = await Incident.findById(req.params.id);
    if (!incident) {
      throw new AppError('Incident not found', 404, 'INCIDENT_NOT_FOUND');
    }

    const previousStatus = incident.status;
    const previousSeverity = incident.severity;
    const previousRunbookId = incident.runbook ? String(incident.runbook) : null;

    const editableFields = [
      'title',
      'service',
      'severity',
      'status',
      'summary',
      'rootCause',
      'resolutionNotes',
      'assignee',
    ];

    for (const field of editableFields) {
      if (req.body[field] !== undefined) {
        incident[field] =
          field === 'assignee' && !String(req.body[field]).trim()
            ? 'Unassigned'
            : req.body[field];
      }
    }

    if (req.body.runbook !== undefined) {
      const resolvedRunbook = await resolveRunbookReference(req.body.runbook);
      incident.runbook = resolvedRunbook ? resolvedRunbook._id : null;
      const newRunbookId = resolvedRunbook ? String(resolvedRunbook._id) : null;

      if (resolvedRunbook && newRunbookId !== previousRunbookId) {
        incident.timeline.push({
          message: `Linked runbook "${resolvedRunbook.title}"`,
          author: incident.assignee || 'On-Call Engineer',
          type: 'RUNBOOK_LINKED',
        });
      }
    }

    if (incident.severity !== previousSeverity) {
      incident.timeline.push({
        message: `Severity changed from ${previousSeverity} to ${incident.severity}`,
        author: req.body.actor?.trim() || incident.assignee || 'On-Call Engineer',
        type: 'STATUS_CHANGE',
      });
    }

    if (incident.status !== previousStatus) {
      incident.timeline.push({
        message: `Status changed from ${previousStatus} to ${incident.status}`,
        author: req.body.actor?.trim() || incident.assignee || 'On-Call Engineer',
        type: 'STATUS_CHANGE',
      });

      if (incident.status === 'RESOLVED') {
        incident.resolvedAt = new Date();
      } else if (previousStatus === 'RESOLVED') {
        incident.resolvedAt = null;
      }
    }

    await incident.save();
    const populated = await Incident.findById(incident._id).populate('runbook').lean();
    res.json({ success: true, data: populated });
  } catch (err) {
    next(err);
  }
}

export async function addTimelineNote(req, res, next) {
  try {
    const message = typeof req.body.message === 'string' ? req.body.message.trim() : '';
    const author =
      typeof req.body.author === 'string' && req.body.author.trim()
        ? req.body.author.trim()
        : 'On-Call Engineer';

    if (!message) {
      throw new AppError('Timeline note message is required', 400, 'VALIDATION_ERROR');
    }

    const incident = await Incident.findById(req.params.id);
    if (!incident) {
      throw new AppError('Incident not found', 404, 'INCIDENT_NOT_FOUND');
    }

    incident.timeline.push({
      message,
      author,
      type: 'NOTE',
    });

    await incident.save();
    const populated = await Incident.findById(incident._id).populate('runbook').lean();
    res.status(201).json({ success: true, data: populated });
  } catch (err) {
    next(err);
  }
}

export async function deleteIncident(req, res, next) {
  try {
    const incident = await Incident.findByIdAndDelete(req.params.id);
    if (!incident) {
      throw new AppError('Incident not found', 404, 'INCIDENT_NOT_FOUND');
    }
    res.json({
      success: true,
      data: { deletedId: incident._id },
    });
  } catch (err) {
    next(err);
  }
}
