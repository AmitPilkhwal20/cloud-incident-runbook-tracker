import { Router } from 'express';
import {
  listRunbooks,
  getRunbookById,
  createRunbook,
  updateRunbook,
  deleteRunbook,
} from '../controllers/runbookController.js';
import { validateObjectId } from '../middleware/validateObjectId.js';

const router = Router();

router.get('/', listRunbooks);
router.post('/', createRunbook);
router.get('/:id', validateObjectId('id'), getRunbookById);
router.patch('/:id', validateObjectId('id'), updateRunbook);
router.delete('/:id', validateObjectId('id'), deleteRunbook);

export default router;
