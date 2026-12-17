import { Router } from 'express';
import {
  getIncidentStats,
  listIncidents,
  getIncidentById,
  createIncident,
  updateIncident,
  addTimelineNote,
  deleteIncident,
} from '../controllers/incidentController.js';
import { validateObjectId } from '../middleware/validateObjectId.js';

const router = Router();

router.get('/stats', getIncidentStats);
router.get('/', listIncidents);
router.post('/', createIncident);
router.get('/:id', validateObjectId('id'), getIncidentById);
router.patch('/:id', validateObjectId('id'), updateIncident);
router.post('/:id/timeline', validateObjectId('id'), addTimelineNote);
router.delete('/:id', validateObjectId('id'), deleteIncident);

export default router;
