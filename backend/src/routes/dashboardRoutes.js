import { Router } from 'express';
import { dashboardSummary } from '../controllers/dashboardController.js';
import { authenticate } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
const router = Router();
router.get('/summary', authenticate, asyncHandler(dashboardSummary));
export default router;
