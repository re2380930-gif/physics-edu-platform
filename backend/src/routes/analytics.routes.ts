import { Router } from 'express';
import { AnalyticsController } from '../controllers/analytics.controller';

const router = Router();
const analyticsController = new AnalyticsController();

router.get('/overview', analyticsController.getOverview);
router.get('/users', analyticsController.getUserAnalytics);
router.get('/courses', analyticsController.getCourseAnalytics);
router.get('/engagement', analyticsController.getEngagementStats);

export default router;
