import { Router } from 'express';
import { assignRoutine, listRoutines } from '../controllers/routineController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
const router = Router();
router.use(authenticate);
router.get('/', asyncHandler(listRoutines));
router.post('/', authorize('trainer', 'admin'), asyncHandler(assignRoutine));
export default router;
