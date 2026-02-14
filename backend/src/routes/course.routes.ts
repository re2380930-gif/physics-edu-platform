import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { CourseController } from '../controllers/course.controller';
import { authMiddleware, optionalAuth, requireTeacher } from '../middleware/auth.middleware';

const router = Router();
const courseController = new CourseController();

// Validation middleware
const createCourseValidation = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Course title is required')
    .isLength({ min: 5, max: 200 })
    .withMessage('Title must be between 5 and 200 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 5000 })
    .withMessage('Description must not exceed 5000 characters'),
  body('shortDescription')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Short description must not exceed 500 characters'),
  body('price')
    .notEmpty()
    .withMessage('Price is required')
    .isFloat({ min: 0 })
    .withMessage('Price must be a positive number'),
  body('grade')
    .optional()
    .trim()
    .isIn(['first_secondary', 'second_secondary', 'third_secondary'])
    .withMessage('Invalid grade'),
];

const updateCourseValidation = [
  body('title')
    .optional()
    .trim()
    .isLength({ min: 5, max: 200 })
    .withMessage('Title must be between 5 and 200 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 5000 })
    .withMessage('Description must not exceed 5000 characters'),
  body('price')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Price must be a positive number'),
];

const getCoursesValidation = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  query('grade')
    .optional()
    .trim()
    .isIn(['first_secondary', 'second_secondary', 'third_secondary'])
    .withMessage('Invalid grade'),
  query('search')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Search query must not exceed 100 characters'),
  query('sortBy')
    .optional()
    .trim()
    .isIn(['createdAt', 'price', 'averageRating', 'enrollmentCount'])
    .withMessage('Invalid sort field'),
  query('sortOrder')
    .optional()
    .trim()
    .isIn(['asc', 'desc'])
    .withMessage('Sort order must be asc or desc'),
];

// Public routes
router.get('/', getCoursesValidation, optionalAuth, courseController.getAllCourses);
router.get('/featured', courseController.getFeaturedCourses);
router.get('/search', courseController.searchCourses);
router.get('/:id', param('id').isUUID().withMessage('Invalid course ID'), optionalAuth, courseController.getCourseById);
router.get('/:id/curriculum', param('id').isUUID().withMessage('Invalid course ID'), courseController.getCourseCurriculum);
router.get('/:id/reviews', param('id').isUUID().withMessage('Invalid course ID'), courseController.getCourseReviews);

// Protected routes (teachers only)
router.post('/', authMiddleware, requireTeacher, createCourseValidation, courseController.createCourse);
router.put('/:id', authMiddleware, requireTeacher, updateCourseValidation, courseController.updateCourse);
router.delete('/:id', authMiddleware, requireTeacher, courseController.deleteCourse);
router.patch('/:id/publish', authMiddleware, requireTeacher, courseController.publishCourse);
router.patch('/:id/unpublish', authMiddleware, requireTeacher, courseController.unpublishCourse);
router.patch('/:id/feature', authMiddleware, requireTeacher, courseController.featureCourse);

// Enrollment routes
router.post('/:id/enroll', authMiddleware, courseController.enrollInCourse);
router.get('/:id/enrollment-status', authMiddleware, courseController.checkEnrollmentStatus);

// Review routes
router.post('/:id/reviews', authMiddleware, courseController.addReview);

export default router;
