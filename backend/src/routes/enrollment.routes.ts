import { Router } from 'express';
import { EnrollmentController } from '../controllers/enrollment.controller';

const router = Router();
const enrollmentController = new EnrollmentController();

router.get('/', enrollmentController.getMyEnrollments);
router.get('/:id', enrollmentController.getEnrollmentDetails);
router.post('/:id/renew', enrollmentController.renewEnrollment);
router.delete('/:id', enrollmentController.cancelEnrollment);

export default router;
