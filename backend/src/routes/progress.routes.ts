import { Router } from 'express';
import { ProgressController } from '../controllers/progress.controller';

const router = Router();
const progressController = new ProgressController();

router.get('/', progressController.getOverallProgress);
router.get('/course/:courseId', progressController.getCourseProgress);
router.get('/stats', progressController.getLearningStats);

export default router;
