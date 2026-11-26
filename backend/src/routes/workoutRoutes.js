import { Router } from 'express';
import { createWorkout, listWorkouts } from '../controllers/workoutController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
const router = Router();
router.use(authenticate);
router.get('/', asyncHandler(listWorkouts));
router.post('/', authorize('member'), asyncHandler(createWorkout));
export default router;
