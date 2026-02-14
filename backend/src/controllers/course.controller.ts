import { Request, Response } from 'express';
import { validationResult } from 'express-validator';
import { PrismaClient } from '@prisma/client';
import { AppError, asyncHandler } from '../middleware/error.middleware';

const prisma = new PrismaClient();

export class CourseController {
  // Get all courses with filtering and pagination
  getAllCourses = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
      });
      return;
    }

    const {
      page = '1',
      limit = '10',
      grade,
      subject,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      isFree,
      isFeatured,
    } = req.query;

    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);
    const skip = (pageNum - 1) * limitNum;

    // Build filter
    const where: any = {
      isPublished: true,
      isDeleted: false,
    };

    if (grade) where.grade = grade;
    if (subject) where.subject = subject;
    if (isFree === 'true') where.isFree = true;
    if (isFeatured === 'true') where.isFeatured = true;

    if (search) {
      where.OR = [
        { title: { contains: search as string, mode: 'insensitive' } },
        { description: { contains: search as string, mode: 'insensitive' } },
      ];
    }

    // Build sort
    const orderBy: any = {};
    orderBy[sortBy as string] = sortOrder;

    // Get courses
    const [courses, total] = await Promise.all([
      prisma.course.findMany({
        where,
        select: {
          id: true,
          title: true,
          shortDescription: true,
          thumbnailUrl: true,
          previewVideoUrl: true,
          price: true,
          discountPrice: true,
          grade: true,
          subject: true,
          durationHours: true,
          lessonsCount: true,
          enrollmentCount: true,
          averageRating: true,
          totalReviews: true,
          isFree: true,
          isFeatured: true,
          teacher: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              avatarUrl: true,
            },
          },
          createdAt: true,
        },
        orderBy,
        skip,
        take: limitNum,
      }),
      prisma.course.count({ where }),
    ]);

    // Check enrollment status for logged-in users
    let coursesWithEnrollment = courses;
    if (req.user) {
      const enrollments = await prisma.enrollment.findMany({
        where: {
          userId: req.user.id,
          courseId: { in: courses.map(c => c.id) },
        },
        select: {
          courseId: true,
          isActive: true,
        },
      });

      const enrollmentMap = new Map(enrollments.map(e => [e.courseId, e.isActive]));

      coursesWithEnrollment = courses.map(course => ({
        ...course,
        isEnrolled: enrollmentMap.has(course.id),
        hasActiveEnrollment: enrollmentMap.get(course.id) || false,
      }));
    }

    res.status(200).json({
      success: true,
      data: coursesWithEnrollment,
      meta: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  });

  // Get featured courses
  getFeaturedCourses = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const courses = await prisma.course.findMany({
      where: {
        isPublished: true,
        isDeleted: false,
        isFeatured: true,
      },
      select: {
        id: true,
        title: true,
        shortDescription: true,
        thumbnailUrl: true,
        previewVideoUrl: true,
        price: true,
        discountPrice: true,
        grade: true,
        durationHours: true,
        lessonsCount: true,
        enrollmentCount: true,
        averageRating: true,
        teacher: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatarUrl: true,
          },
        },
      },
      orderBy: { enrollmentCount: 'desc' },
      take: 6,
    });

    res.status(200).json({
      success: true,
      data: courses,
    });
  });

  // Search courses
  searchCourses = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { q, grade, page = '1', limit = '10' } = req.query;

    if (!q) {
      throw new AppError('Search query is required', 400);
    }

    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);
    const skip = (pageNum - 1) * limitNum;

    const where: any = {
      isPublished: true,
      isDeleted: false,
      OR: [
        { title: { contains: q as string, mode: 'insensitive' } },
        { description: { contains: q as string, mode: 'insensitive' } },
        { subject: { contains: q as string, mode: 'insensitive' } },
      ],
    };

    if (grade) where.grade = grade;

    const [courses, total] = await Promise.all([
      prisma.course.findMany({
        where,
        select: {
          id: true,
          title: true,
          shortDescription: true,
          thumbnailUrl: true,
          price: true,
          discountPrice: true,
          grade: true,
          subject: true,
          durationHours: true,
          enrollmentCount: true,
          averageRating: true,
          teacher: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          },
        },
        skip,
        take: limitNum,
      }),
      prisma.course.count({ where }),
    ]);

    res.status(200).json({
      success: true,
      data: courses,
      meta: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  });

  // Get course by ID
  getCourseById = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;

    const course = await prisma.course.findUnique({
      where: { id },
      include: {
        teacher: {
          select: {
            id: true,
            firstName: true,
            secondName: true,
            lastName: true,
            avatarUrl: true,
            bio: true,
          },
        },
        _count: {
          select: {
            enrollments: true,
            reviews: true,
          },
        },
      },
    });

    if (!course || course.isDeleted) {
      throw new AppError('Course not found', 404);
    }

    if (!course.isPublished) {
      // Only allow teacher or admin to view unpublished course
      if (!req.user || (req.user.id !== course.teacherId && req.user.role === 'STUDENT')) {
        throw new AppError('Course not found', 404);
      }
    }

    // Check enrollment status
    let enrollmentStatus = null;
    if (req.user) {
      const enrollment = await prisma.enrollment.findFirst({
        where: {
          userId: req.user.id,
          courseId: id,
        },
      });
      enrollmentStatus = enrollment;
    }

    res.status(200).json({
      success: true,
      data: {
        ...course,
        enrollmentStatus,
      },
    });
  });

  // Get course curriculum
  getCourseCurriculum = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;

    const course = await prisma.course.findUnique({
      where: { id },
      include: {
        units: {
          where: { isPublished: true },
          orderBy: { orderIndex: 'asc' },
          include: {
            lessons: {
              where: { isPublished: true },
              orderBy: { orderIndex: 'asc' },
              select: {
                id: true,
                title: true,
                description: true,
                orderIndex: true,
                videoDuration: true,
                hasQuiz: true,
                hasExercise: true,
                isPreview: true,
                attachments: {
                  select: {
                    id: true,
                    title: true,
                    fileType: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!course || course.isDeleted) {
      throw new AppError('Course not found', 404);
    }

    res.status(200).json({
      success: true,
      data: {
        courseId: course.id,
        courseTitle: course.title,
        units: course.units,
      },
    });
  });

  // Get course reviews
  getCourseReviews = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const { page = '1', limit = '10' } = req.query;

    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);
    const skip = (pageNum - 1) * limitNum;

    const course = await prisma.course.findUnique({
      where: { id },
    });

    if (!course || course.isDeleted) {
      throw new AppError('Course not found', 404);
    }

    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where: {
          courseId: id,
          isApproved: true,
        },
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              avatarUrl: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limitNum,
      }),
      prisma.review.count({
        where: {
          courseId: id,
          isApproved: true,
        },
      }),
    ]);

    res.status(200).json({
      success: true,
      data: reviews,
      meta: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  });

  // Create course (teacher only)
  createCourse = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
      });
      return;
    }

    const {
      title,
      description,
      shortDescription,
      thumbnailUrl,
      previewVideoUrl,
      price,
      discountPrice,
      discountExpiry,
      grade,
      subject,
      semester,
      academicYear,
    } = req.body;

    const course = await prisma.course.create({
      data: {
        title,
        description,
        shortDescription,
        thumbnailUrl,
        previewVideoUrl,
        price: parseFloat(price),
        discountPrice: discountPrice ? parseFloat(discountPrice) : null,
        discountExpiry: discountExpiry ? new Date(discountExpiry) : null,
        grade,
        subject: subject || 'Physics',
        semester,
        academicYear,
        teacherId: req.user!.id,
      },
    });

    res.status(201).json({
      success: true,
      message: 'Course created successfully',
      data: course,
    });
  });

  // Update course (teacher only)
  updateCourse = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
      });
      return;
    }

    const { id } = req.params;
    const updateData = req.body;

    // Check if course exists and belongs to teacher
    const existingCourse = await prisma.course.findUnique({
      where: { id },
    });

    if (!existingCourse) {
      throw new AppError('Course not found', 404);
    }

    if (existingCourse.teacherId !== req.user!.id && req.user!.role !== 'ADMIN' && req.user!.role !== 'SUPER_ADMIN') {
      throw new AppError('You are not authorized to update this course', 403);
    }

    // Parse numeric fields
    if (updateData.price) updateData.price = parseFloat(updateData.price);
    if (updateData.discountPrice) updateData.discountPrice = parseFloat(updateData.discountPrice);
    if (updateData.discountExpiry) updateData.discountExpiry = new Date(updateData.discountExpiry);

    const course = await prisma.course.update({
      where: { id },
      data: updateData,
    });

    res.status(200).json({
      success: true,
      message: 'Course updated successfully',
      data: course,
    });
  });

  // Delete course (teacher only)
  deleteCourse = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;

    const course = await prisma.course.findUnique({
      where: { id },
    });

    if (!course) {
      throw new AppError('Course not found', 404);
    }

    if (course.teacherId !== req.user!.id && req.user!.role !== 'ADMIN' && req.user!.role !== 'SUPER_ADMIN') {
      throw new AppError('You are not authorized to delete this course', 403);
    }

    // Soft delete
    await prisma.course.update({
      where: { id },
      data: {
        isDeleted: true,
        deletedAt: new Date(),
      },
    });

    res.status(200).json({
      success: true,
      message: 'Course deleted successfully',
    });
  });

  // Publish course
  publishCourse = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;

    const course = await prisma.course.findUnique({
      where: { id },
    });

    if (!course) {
      throw new AppError('Course not found', 404);
    }

    if (course.teacherId !== req.user!.id && req.user!.role !== 'ADMIN' && req.user!.role !== 'SUPER_ADMIN') {
      throw new AppError('You are not authorized to publish this course', 403);
    }

    await prisma.course.update({
      where: { id },
      data: {
        isPublished: true,
        publishedAt: new Date(),
      },
    });

    res.status(200).json({
      success: true,
      message: 'Course published successfully',
    });
  });

  // Unpublish course
  unpublishCourse = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;

    const course = await prisma.course.findUnique({
      where: { id },
    });

    if (!course) {
      throw new AppError('Course not found', 404);
    }

    if (course.teacherId !== req.user!.id && req.user!.role !== 'ADMIN' && req.user!.role !== 'SUPER_ADMIN') {
      throw new AppError('You are not authorized to unpublish this course', 403);
    }

    await prisma.course.update({
      where: { id },
      data: {
        isPublished: false,
      },
    });

    res.status(200).json({
      success: true,
      message: 'Course unpublished successfully',
    });
  });

  // Feature course (admin only)
  featureCourse = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;

    const course = await prisma.course.findUnique({
      where: { id },
    });

    if (!course) {
      throw new AppError('Course not found', 404);
    }

    await prisma.course.update({
      where: { id },
      data: { isFeatured: true },
    });

    res.status(200).json({
      success: true,
      message: 'Course featured successfully',
    });
  });

  // Enroll in course
  enrollInCourse = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const userId = req.user!.id;

    const course = await prisma.course.findUnique({
      where: { id },
    });

    if (!course || !course.isPublished || course.isDeleted) {
      throw new AppError('Course not found', 404);
    }

    // Check if already enrolled
    const existingEnrollment = await prisma.enrollment.findFirst({
      where: {
        userId,
        courseId: id,
      },
    });

    if (existingEnrollment) {
      throw new AppError('You are already enrolled in this course', 409);
    }

    // For free courses, enroll directly
    if (course.isFree || course.price === 0) {
      const enrollment = await prisma.enrollment.create({
        data: {
          userId,
          courseId: id,
          enrollmentType: 'FREE',
        },
      });

      // Update enrollment count
      await prisma.course.update({
        where: { id },
        data: { enrollmentCount: { increment: 1 } },
      });

      res.status(201).json({
        success: true,
        message: 'Enrolled successfully',
        data: enrollment,
      });
      return;
    }

    // For paid courses, return payment info
    res.status(200).json({
      success: true,
      message: 'Payment required',
      data: {
        courseId: id,
        price: course.discountPrice || course.price,
        paymentUrl: `/api/payments/create-intent?courseId=${id}`,
      },
    });
  });

  // Check enrollment status
  checkEnrollmentStatus = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const userId = req.user!.id;

    const enrollment = await prisma.enrollment.findFirst({
      where: {
        userId,
        courseId: id,
      },
    });

    res.status(200).json({
      success: true,
      data: {
        isEnrolled: !!enrollment,
        enrollment,
      },
    });
  });

  // Add review
  addReview = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const { rating, title, comment } = req.body;
    const userId = req.user!.id;

    // Check if user is enrolled
    const enrollment = await prisma.enrollment.findFirst({
      where: {
        userId,
        courseId: id,
        isActive: true,
      },
    });

    if (!enrollment) {
      throw new AppError('You must be enrolled in this course to leave a review', 403);
    }

    // Check if already reviewed
    const existingReview = await prisma.review.findFirst({
      where: {
        userId,
        courseId: id,
      },
    });

    if (existingReview) {
      throw new AppError('You have already reviewed this course', 409);
    }

    // Create review
    const review = await prisma.review.create({
      data: {
        courseId: id,
        userId,
        rating: parseInt(rating),
        title,
        comment,
      },
    });

    // Update course rating
    const reviews = await prisma.review.findMany({
      where: { courseId: id, isApproved: true },
      select: { rating: true },
    });

    const averageRating = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;

    await prisma.course.update({
      where: { id },
      data: {
        averageRating,
        totalReviews: reviews.length,
      },
    });

    res.status(201).json({
      success: true,
      message: 'Review submitted successfully',
      data: review,
    });
  });
}
