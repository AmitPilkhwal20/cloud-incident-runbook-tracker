import { Runbook } from '../models/Runbook.js';
import { Incident } from '../models/Incident.js';
import { AppError } from '../utils/AppError.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeRunbookPayload(body) {
  const payload = {};
  const allowedFields = ['title', 'service', 'category', 'summary', 'owner'];
  for (const field of allowedFields) {
    if (body[field] !== undefined) {
      payload[field] = body[field];
    }
  }
  if (body.steps !== undefined) {
    payload.steps = Array.isArray(body.steps)
      ? body.steps.map((step) => String(step).trim()).filter(Boolean)
      : [];
  }
  if (body.tags !== undefined) {
    payload.tags = Array.isArray(body.tags)
      ? [...new Set(body.tags.map((tag) => String(tag).trim().toLowerCase()).filter(Boolean))]
      : [];
  }
  return payload;
}

export async function listRunbooks(req, res, next) {
  try {
    const { category, service, q } = req.query;
    const filter = {};

    if (category && category !== 'ALL') {
      filter.category = category;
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
        { tags: { $regex: pattern, $options: 'i' } },
      ];
    }

    const runbooks = await Runbook.find(filter).sort({ updatedAt: -1 }).lean();
    res.json({ success: true, data: runbooks });
  } catch (err) {
    next(err);
  }
}

export async function getRunbookById(req, res, next) {
  try {
    const runbook = await Runbook.findById(req.params.id).lean();
    if (!runbook) {
      throw new AppError('Runbook not found', 404, 'RUNBOOK_NOT_FOUND');
    }

    const linkedIncidentsCount = await Incident.countDocuments({ runbook: runbook._id });
    res.json({
      success: true,
      data: { ...runbook, linkedIncidentsCount },
    });
  } catch (err) {
    next(err);
  }
}

export async function createRunbook(req, res, next) {
  try {
    const payload = normalizeRunbookPayload(req.body);
    const runbook = await Runbook.create(payload);
    res.status(201).json({ success: true, data: runbook });
  } catch (err) {
    next(err);
  }
}

export async function updateRunbook(req, res, next) {
  try {
    const payload = normalizeRunbookPayload(req.body);
    const runbook = await Runbook.findByIdAndUpdate(req.params.id, payload, {
      new: true,
      runValidators: true,
    });

    if (!runbook) {
      throw new AppError('Runbook not found', 404, 'RUNBOOK_NOT_FOUND');
    }

    res.json({ success: true, data: runbook });
  } catch (err) {
    next(err);
  }
}

export async function deleteRunbook(req, res, next) {
  try {
    const runbook = await Runbook.findByIdAndDelete(req.params.id);
    if (!runbook) {
      throw new AppError('Runbook not found', 404, 'RUNBOOK_NOT_FOUND');
    }

    await Incident.updateMany({ runbook: runbook._id }, { $set: { runbook: null } });

    res.json({
      success: true,
      data: { deletedId: runbook._id },
    });
  } catch (err) {
    next(err);
  }
}
