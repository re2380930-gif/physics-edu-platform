import { Request, Response } from 'express';
import { validationResult } from 'express-validator';
import { PrismaClient } from '@prisma/client';
import { AppError, asyncHandler } from '../middleware/error.middleware';

const prisma = new PrismaClient();

export class UserController {
  // Get current user profile
  getProfile = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user!.id;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        firstName: true,
        secondName: true,
        thirdName: true,
        lastName: true,
        unofficialName: true,
        email: true,
        phone: true,
        avatarUrl: true,
        bio: true,
        role: true,
        grade: true,
        gender: true,
        specialization: true,
        governorate: true,
        parentName: true,
        parentPhone: true,
        relationship: true,
        emailVerified: true,
        phoneVerified: true,
        createdAt: true,
        _count: {
          select: {
            enrollments: true,
            certificates: true,
          },
        },
      },
    });

    if (!user) {
      throw new AppError('User not found', 404);
    }

    res.status(200).json({
      success: true,
      data: { user },
    });
  });

  // Update profile
  updateProfile = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
      });
      return;
    }

    const userId = req.user!.id;
    const updateData = req.body;

    // Remove sensitive fields
    delete updateData.password;
    delete updateData.passwordHash;
    delete updateData.role;
    delete updateData.emailVerified;
    delete updateData.isActive;

    const user = await prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        firstName: true,
        secondName: true,
        lastName: true,
        email: true,
        phone: true,
        avatarUrl: true,
        bio: true,
        grade: true,
        gender: true,
        specialization: true,
        governorate: true,
        updatedAt: true,
      },
    });

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: { user },
    });
  });

  // Upload avatar
  uploadAvatar = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    // TODO: Implement file upload to S3/Cloudinary
    res.status(200).json({
      success: true,
      message: 'Avatar upload endpoint - implement with multer and S3',
    });
  });

  // Get user enrollments
  getEnrollments = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user!.id;
    const { page = '1', limit = '10' } = req.query;

    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);
    const skip = (pageNum - 1) * limitNum;

    const [enrollments, total] = await Promise.all([
      prisma.enrollment.findMany({
        where: { userId },
        include: {
          course: {
            select: {
              id: true,
              title: true,
              thumbnailUrl: true,
              teacher: {
                select: {
                  firstName: true,
                  lastName: true,
                },
              },
            },
          },
        },
        orderBy: { enrollmentDate: 'desc' },
        skip,
        take: limitNum,
      }),
      prisma.enrollment.count({ where: { userId } }),
    ]);

    res.status(200).json({
      success: true,
      data: enrollments,
      meta: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  });

  // Get user progress
  getProgress = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user!.id;

    const progress = await prisma.progress.findMany({
      where: { userId },
      include: {
        lesson: {
          select: {
            id: true,
            title: true,
            unit: {
              select: {
                title: true,
                course: {
                  select: {
                    title: true,
                  },
                },
              },
            },
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    res.status(200).json({
      success: true,
      data: progress,
    });
  });

  // Get user certificates
  getCertificates = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user!.id;

    const certificates = await prisma.certificate.findMany({
      where: { userId },
      include: {
        course: {
          select: {
            title: true,
            thumbnailUrl: true,
          },
        },
      },
      orderBy: { completionDate: 'desc' },
    });

    res.status(200).json({
      success: true,
      data: certificates,
    });
  });

  // Get notifications
  getNotifications = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user!.id;
    const { page = '1', limit = '20', unreadOnly } = req.query;

    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);
    const skip = (pageNum - 1) * limitNum;

    const where: any = { userId };
    if (unreadOnly === 'true') {
      where.isRead = false;
    }

    const [notifications, total, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limitNum,
      }),
      prisma.notification.count({ where }),
      prisma.notification.count({ where: { userId, isRead: false } }),
    ]);

    res.status(200).json({
      success: true,
      data: notifications,
      meta: {
        page: pageNum,
        limit: limitNum,
        total,
        unreadCount,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  });

  // Mark notification as read
  markNotificationRead = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const userId = req.user!.id;

    await prisma.notification.updateMany({
      where: {
        id,
        userId,
      },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });

    res.status(200).json({
      success: true,
      message: 'Notification marked as read',
    });
  });

  // Get teacher courses
  getTeacherCourses = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user!.id;

    if (req.user!.role === 'STUDENT') {
      throw new AppError('Access denied', 403);
    }

    const courses = await prisma.course.findMany({
      where: { teacherId: userId },
      include: {
        _count: {
          select: {
            enrollments: true,
            units: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.status(200).json({
      success: true,
      data: courses,
    });
  });

  // Get teacher students
  getTeacherStudents = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user!.id;

    if (req.user!.role === 'STUDENT') {
      throw new AppError('Access denied', 403);
    }

    const enrollments = await prisma.enrollment.findMany({
      where: {
        course: {
          teacherId: userId,
        },
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            avatarUrl: true,
          },
        },
        course: {
          select: {
            title: true,
          },
        },
      },
      orderBy: { enrollmentDate: 'desc' },
    });

    res.status(200).json({
      success: true,
      data: enrollments,
    });
  });

  // Get teacher earnings
  getTeacherEarnings = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user!.id;

    if (req.user!.role === 'STUDENT') {
      throw new AppError('Access denied', 403);
    }

    // Get all paid enrollments for teacher's courses
    const enrollments = await prisma.enrollment.findMany({
      where: {
        course: {
          teacherId: userId,
        },
        paymentId: { not: null },
      },
      include: {
        payment: true,
        course: {
          select: {
            title: true,
          },
        },
      },
    });

    const totalEarnings = enrollments.reduce((sum, e) => {
      return sum + (e.payment?.amount.toNumber() || 0);
    }, 0);

    res.status(200).json({
      success: true,
      data: {
        totalEarnings,
        totalEnrollments: enrollments.length,
        enrollments,
      },
    });
  });

  // Admin: Get all users
  getAllUsers = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { page = '1', limit = '20', role, search } = req.query;

    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);
    const skip = (pageNum - 1) * limitNum;

    const where: any = { isDeleted: false };
    if (role) where.role = role;
    if (search) {
      where.OR = [
        { firstName: { contains: search as string, mode: 'insensitive' } },
        { lastName: { contains: search as string, mode: 'insensitive' } },
        { email: { contains: search as string, mode: 'insensitive' } },
      ];
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          phone: true,
          role: true,
          isActive: true,
          emailVerified: true,
          createdAt: true,
          _count: {
            select: {
              enrollments: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limitNum,
      }),
      prisma.user.count({ where }),
    ]);

    res.status(200).json({
      success: true,
      data: users,
      meta: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  });

  // Admin: Get user by ID
  getUserById = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;

    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        enrollments: {
          include: {
            course: {
              select: {
                title: true,
              },
            },
          },
        },
        certificates: true,
        _count: {
          select: {
            enrollments: true,
            certificates: true,
          },
        },
      },
    });

    if (!user) {
      throw new AppError('User not found', 404);
    }

    res.status(200).json({
      success: true,
      data: { user },
    });
  });

  // Admin: Update user status
  updateUserStatus = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const { isActive } = req.body;

    const user = await prisma.user.update({
      where: { id },
      data: { isActive },
    });

    res.status(200).json({
      success: true,
      message: `User ${isActive ? 'activated' : 'deactivated'} successfully`,
      data: { user },
    });
  });

  // Admin: Delete user
  deleteUser = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;

    await prisma.user.update({
      where: { id },
      data: {
        isDeleted: true,
        deletedAt: new Date(),
      },
    });

    res.status(200).json({
      success: true,
      message: 'User deleted successfully',
    });
  });
}
