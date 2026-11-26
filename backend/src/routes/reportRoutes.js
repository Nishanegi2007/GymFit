import { Router } from 'express';
import { progressReport, revenueByPlan } from '../controllers/reportController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
const router = Router();
router.use(authenticate);
router.get('/progress/:memberId', asyncHandler(progressReport));
router.get('/revenue-by-plan', authorize('admin'), asyncHandler(revenueByPlan));
export default router;
