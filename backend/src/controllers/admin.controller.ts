import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { asyncHandler } from '../middleware/error.middleware';

const prisma = new PrismaClient();

export class AdminController {
  // Get dashboard data
  getDashboard = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const [
      totalUsers,
      totalCourses,
      totalEnrollments,
      totalRevenue,
      pendingTeachers,
      pendingCourses,
    ] = await Promise.all([
      prisma.user.count({ where: { isDeleted: false } }),
      prisma.course.count({ where: { isDeleted: false } }),
      prisma.enrollment.count(),
      prisma.payment.aggregate({
        where: { status: 'COMPLETED' },
        _sum: { amount: true },
      }),
      prisma.user.count({ where: { role: 'TEACHER', isActive: false } }),
      prisma.course.count({ where: { isPublished: false, isDeleted: false } }),
    ]);

    // Recent activity
    const recentUsers = await prisma.user.findMany({
      where: { isDeleted: false },
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    const recentPayments = await prisma.payment.findMany({
      where: { status: 'COMPLETED' },
      orderBy: { createdAt: 'desc' },
      take: 5,
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
        course: {
          select: {
            title: true,
          },
        },
      },
    });

    res.status(200).json({
      success: true,
      data: {
        overview: {
          totalUsers,
          totalCourses,
          totalEnrollments,
          totalRevenue: totalRevenue._sum.amount || 0,
          pendingTeachers,
          pendingCourses,
        },
        recentUsers,
        recentPayments,
      },
    });
  });

  // Get stats
  getStats = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { startDate, endDate } = req.query;

    const start = startDate ? new Date(startDate as string) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(endDate as string) : new Date();

    // Daily stats
    const dailyStats = await prisma.$queryRaw`
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as count
      FROM users
      WHERE created_at BETWEEN ${start} AND ${end}
      GROUP BY DATE(created_at)
      ORDER BY date
    `;

    // Revenue by day
    const revenueByDay = await prisma.$queryRaw`
      SELECT 
        DATE(created_at) as date,
        SUM(amount) as revenue
      FROM payments
      WHERE status = 'COMPLETED' AND created_at BETWEEN ${start} AND ${end}
      GROUP BY DATE(created_at)
      ORDER BY date
    `;

    res.status(200).json({
      success: true,
      data: {
        dailyStats,
        revenueByDay,
      },
    });
  });

  // Get pending teachers
  getPendingTeachers = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const teachers = await prisma.user.findMany({
      where: {
        role: 'TEACHER',
        isActive: false,
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        specialization: true,
        bio: true,
        createdAt: true,
      },
    });

    res.status(200).json({
      success: true,
      data: teachers,
    });
  });

  // Approve teacher
  approveTeacher = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;

    await prisma.user.update({
      where: { id },
      data: { isActive: true },
    });

    res.status(200).json({
      success: true,
      message: 'Teacher approved successfully',
    });
  });

  // Get pending courses
  getPendingCourses = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const courses = await prisma.course.findMany({
      where: {
        isPublished: false,
        isDeleted: false,
      },
      include: {
        teacher: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        _count: {
          select: {
            units: true,
          },
        },
      },
    });

    res.status(200).json({
      success: true,
      data: courses,
    });
  });

  // Approve course
  approveCourse = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;

    await prisma.course.update({
      where: { id },
      data: {
        isPublished: true,
        publishedAt: new Date(),
      },
    });

    res.status(200).json({
      success: true,
      message: 'Course approved and published',
    });
  });

  // Create announcement
  createAnnouncement = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { title, content, targetRoles, targetGrades, priority } = req.body;

    const announcement = await prisma.announcement.create({
      data: {
        title,
        content,
        targetRoles,
        targetGrades,
        priority,
        createdBy: req.user!.id,
      },
    });

    // TODO: Send notifications to target users

    res.status(201).json({
      success: true,
      message: 'Announcement created',
      data: announcement,
    });
  });

  // Get revenue report
  getRevenueReport = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { startDate, endDate } = req.query;

    const start = startDate ? new Date(startDate as string) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(endDate as string) : new Date();

    const payments = await prisma.payment.findMany({
      where: {
        status: 'COMPLETED',
        createdAt: {
          gte: start,
          lte: end,
        },
      },
      include: {
        course: {
          select: {
            title: true,
          },
        },
      },
    });

    const totalRevenue = payments.reduce((sum, p) => sum + p.amount.toNumber(), 0);

    res.status(200).json({
      success: true,
      data: {
        totalRevenue,
        payments,
      },
    });
  });

  // Get enrollment report
  getEnrollmentReport = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { startDate, endDate } = req.query;

    const start = startDate ? new Date(startDate as string) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(endDate as string) : new Date();

    const enrollments = await prisma.enrollment.findMany({
      where: {
        enrollmentDate: {
          gte: start,
          lte: end,
        },
      },
      include: {
        course: {
          select: {
            title: true,
          },
        },
        user: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    });

    res.status(200).json({
      success: true,
      data: enrollments,
    });
  });
}
