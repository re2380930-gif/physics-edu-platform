import { Router } from 'express';
import { AdminController } from '../controllers/admin.controller';
import { requireAdmin } from '../middleware/auth.middleware';

const router = Router();
const adminController = new AdminController();

// Dashboard
router.get('/dashboard', requireAdmin, adminController.getDashboard);
router.get('/stats', requireAdmin, adminController.getStats);

// User management
router.get('/users/pending', requireAdmin, adminController.getPendingTeachers);
router.patch('/users/:id/approve', requireAdmin, adminController.approveTeacher);

// Course management
router.get('/courses/pending', requireAdmin, adminController.getPendingCourses);
router.patch('/courses/:id/approve', requireAdmin, adminController.approveCourse);

// Content management
router.post('/announcements', requireAdmin, adminController.createAnnouncement);

// Reports
router.get('/reports/revenue', requireAdmin, adminController.getRevenueReport);
router.get('/reports/enrollments', requireAdmin, adminController.getEnrollmentReport);

export default router;
