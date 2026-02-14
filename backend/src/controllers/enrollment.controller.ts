import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AppError, asyncHandler } from '../middleware/error.middleware';

const prisma = new PrismaClient();

export class EnrollmentController {
  // Get my enrollments
  getMyEnrollments = asyncHandler(async (req: Request, res: Response): Promise<void> => {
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
              description: true,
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

  // Get enrollment details
  getEnrollmentDetails = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const userId = req.user!.id;

    const enrollment = await prisma.enrollment.findFirst({
      where: {
        id,
        userId,
      },
      include: {
        course: {
          include: {
            teacher: {
              select: {
                firstName: true,
                lastName: true,
                email: true,
              },
            },
            units: {
              include: {
                lessons: {
                  select: {
                    id: true,
                    title: true,
                    videoDuration: true,
                  },
                },
              },
            },
          },
        },
        payment: true,
      },
    });

    if (!enrollment) {
      throw new AppError('Enrollment not found', 404);
    }

    // Get progress for each lesson
    const lessonIds = enrollment.course.units.flatMap(u => u.lessons.map(l => l.id));
    const progress = await prisma.progress.findMany({
      where: {
        userId,
        lessonId: { in: lessonIds },
      },
    });

    const progressMap = new Map(progress.map(p => [p.lessonId, p]));

    res.status(200).json({
      success: true,
      data: {
        enrollment,
        progress: progressMap,
      },
    });
  });

  // Renew enrollment
  renewEnrollment = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const userId = req.user!.id;

    const enrollment = await prisma.enrollment.findFirst({
      where: {
        id,
        userId,
      },
    });

    if (!enrollment) {
      throw new AppError('Enrollment not found', 404);
    }

    // Extend expiry date by 1 year
    const newExpiryDate = new Date();
    newExpiryDate.setFullYear(newExpiryDate.getFullYear() + 1);

    const updatedEnrollment = await prisma.enrollment.update({
      where: { id },
      data: {
        expiryDate: newExpiryDate,
        isActive: true,
      },
    });

    res.status(200).json({
      success: true,
      message: 'Enrollment renewed successfully',
      data: updatedEnrollment,
    });
  });

  // Cancel enrollment
  cancelEnrollment = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const userId = req.user!.id;

    const enrollment = await prisma.enrollment.findFirst({
      where: {
        id,
        userId,
      },
    });

    if (!enrollment) {
      throw new AppError('Enrollment not found', 404);
    }

    await prisma.enrollment.update({
      where: { id },
      data: {
        isActive: false,
      },
    });

    res.status(200).json({
      success: true,
      message: 'Enrollment cancelled successfully',
    });
  });
}
