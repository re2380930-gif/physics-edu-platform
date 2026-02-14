import { Router } from 'express';
import { body } from 'express-validator';
import { UserController } from '../controllers/user.controller';
import { requireAdmin } from '../middleware/auth.middleware';

const router = Router();
const userController = new UserController();

const updateProfileValidation = [
  body('firstName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 }),
  body('lastName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 }),
  body('phone')
    .optional()
    .trim()
    .matches(/^01[0-2,5]{1}[0-9]{8}$/),
];

// Profile routes
router.get('/profile', userController.getProfile);
router.put('/profile', updateProfileValidation, userController.updateProfile);
router.post('/avatar', userController.uploadAvatar);

// Student routes
router.get('/enrollments', userController.getEnrollments);
router.get('/progress', userController.getProgress);
router.get('/certificates', userController.getCertificates);
router.get('/notifications', userController.getNotifications);
router.patch('/notifications/:id/read', userController.markNotificationRead);

// Teacher routes
router.get('/my-courses', userController.getTeacherCourses);
router.get('/my-students', userController.getTeacherStudents);
router.get('/earnings', userController.getTeacherEarnings);

// Admin routes
router.get('/', requireAdmin, userController.getAllUsers);
router.get('/:id', requireAdmin, userController.getUserById);
router.patch('/:id/status', requireAdmin, userController.updateUserStatus);
router.delete('/:id', requireAdmin, userController.deleteUser);

export default router;
