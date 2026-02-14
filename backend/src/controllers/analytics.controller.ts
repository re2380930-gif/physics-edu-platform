import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { asyncHandler } from '../middleware/error.middleware';

const prisma = new PrismaClient();

export class AnalyticsController {
  // Get overview analytics
  getOverview = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const [
      totalUsers,
      activeUsers,
      totalCourses,
      publishedCourses,
      totalEnrollments,
      completedEnrollments,
      totalRevenue,
      monthlyRevenue,
    ] = await Promise.all([
      prisma.user.count({ where: { isDeleted: false } }),
      prisma.user.count({ where: { isDeleted: false, isActive: true } }),
      prisma.course.count({ where: { isDeleted: false } }),
      prisma.course.count({ where: { isDeleted: false, isPublished: true } }),
      prisma.enrollment.count(),
      prisma.enrollment.count({ where: { isCompleted: true } }),
      prisma.payment.aggregate({
        where: { status: 'COMPLETED' },
        _sum: { amount: true },
      }),
      prisma.payment.aggregate({
        where: {
          status: 'COMPLETED',
          createdAt: {
            gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
          },
        },
        _sum: { amount: true },
      }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        users: {
          total: totalUsers,
          active: activeUsers,
        },
        courses: {
          total: totalCourses,
          published: publishedCourses,
        },
        enrollments: {
          total: totalEnrollments,
          completed: completedEnrollments,
          completionRate: totalEnrollments > 0
            ? (completedEnrollments / totalEnrollments) * 100
            : 0,
        },
        revenue: {
          total: totalRevenue._sum.amount || 0,
          monthly: monthlyRevenue._sum.amount || 0,
        },
      },
    });
  });

  // Get user analytics
  getUserAnalytics = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { startDate, endDate } = req.query;

    const start = startDate
      ? new Date(startDate as string)
      : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(endDate as string) : new Date();

    // New users by day
    const newUsers = await prisma.$queryRaw`
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as count
      FROM users
      WHERE created_at BETWEEN ${start} AND ${end}
        AND is_deleted = false
      GROUP BY DATE(created_at)
      ORDER BY date
    `;

    // Users by role
    const usersByRole = await prisma.user.groupBy({
      by: ['role'],
      where: { isDeleted: false },
      _count: { id: true },
    });

    // Users by grade
    const usersByGrade = await prisma.user.groupBy({
      by: ['grade'],
      where: { isDeleted: false, grade: { not: null } },
      _count: { id: true },
    });

    res.status(200).json({
      success: true,
      data: {
        newUsers,
        usersByRole,
        usersByGrade,
      },
    });
  });

  // Get course analytics
  getCourseAnalytics = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    // Top courses by enrollment
    const topCourses = await prisma.course.findMany({
      where: { isPublished: true, isDeleted: false },
      orderBy: { enrollmentCount: 'desc' },
      take: 10,
      select: {
        id: true,
        title: true,
        enrollmentCount: true,
        averageRating: true,
        teacher: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    // Courses by grade
    const coursesByGrade = await prisma.course.groupBy({
      by: ['grade'],
      where: { isDeleted: false, grade: { not: null } },
      _count: { id: true },
    });

    // Average ratings
    const avgRating = await prisma.course.aggregate({
      where: { isPublished: true },
      _avg: { averageRating: true },
    });

    res.status(200).json({
      success: true,
      data: {
        topCourses,
        coursesByGrade,
        averageRating: avgRating._avg.averageRating || 0,
      },
    });
  });

  // Get engagement stats
  getEngagementStats = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { startDate, endDate } = req.query;

    const start = startDate
      ? new Date(startDate as string)
      : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(endDate as string) : new Date();

    // Daily active users
    const dailyActiveUsers = await prisma.$queryRaw`
      SELECT 
        DATE(last_login) as date,
        COUNT(*) as count
      FROM users
      WHERE last_login BETWEEN ${start} AND ${end}
      GROUP BY DATE(last_login)
      ORDER BY date
    `;

    // Total watch time
    const totalWatchTime = await prisma.progress.aggregate({
      _sum: { watchTime: true },
    });

    // Quiz attempts
    const quizStats = await prisma.quizAttempt.groupBy({
      by: ['status'],
      _count: { id: true },
    });

    // Messages sent
    const messagesCount = await prisma.message.count({
      where: {
        createdAt: {
          gte: start,
          lte: end,
        },
      },
    });

    res.status(200).json({
      success: true,
      data: {
        dailyActiveUsers,
        totalWatchTime: totalWatchTime._sum.watchTime || 0,
        quizStats,
        messagesCount,
      },
    });
  });
}
