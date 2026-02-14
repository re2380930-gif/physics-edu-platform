import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { asyncHandler } from '../middleware/error.middleware';

const prisma = new PrismaClient();

export class ProgressController {
  // Get overall progress
  getOverallProgress = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user!.id;

    const [
      totalEnrollments,
      completedEnrollments,
      totalProgress,
      totalTimeSpent,
      totalCertificates,
    ] = await Promise.all([
      prisma.enrollment.count({ where: { userId } }),
      prisma.enrollment.count({ where: { userId, isCompleted: true } }),
      prisma.progress.count({ where: { userId, isCompleted: true } }),
      prisma.enrollment.aggregate({
        where: { userId },
        _sum: { totalTimeSpent: true },
      }),
      prisma.certificate.count({ where: { userId } }),
    ]);

    const averageCompletion = totalEnrollments > 0
      ? await prisma.enrollment.aggregate({
          where: { userId },
          _avg: { completionPercentage: true },
        })
      : { _avg: { completionPercentage: 0 } };

    res.status(200).json({
      success: true,
      data: {
        totalEnrollments,
        completedEnrollments,
        totalLessonsCompleted: totalProgress,
        totalTimeSpent: totalTimeSpent._sum.totalTimeSpent || 0,
        totalCertificates,
        averageCompletion: averageCompletion._avg.completionPercentage || 0,
      },
    });
  });

  // Get course progress
  getCourseProgress = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { courseId } = req.params;
    const userId = req.user!.id;

    const enrollment = await prisma.enrollment.findFirst({
      where: {
        userId,
        courseId,
      },
      include: {
        course: {
          include: {
            units: {
              include: {
                lessons: true,
              },
            },
          },
        },
      },
    });

    if (!enrollment) {
      res.status(200).json({
        success: true,
        data: null,
      });
      return;
    }

    const lessonIds = enrollment.course.units.flatMap(u => u.lessons.map(l => l.id));

    const progress = await prisma.progress.findMany({
      where: {
        userId,
        lessonId: { in: lessonIds },
      },
    });

    const progressMap = new Map(progress.map(p => [p.lessonId, p]));

    // Calculate unit progress
    const unitProgress = enrollment.course.units.map(unit => {
      const unitLessons = unit.lessons;
      const completedLessons = unitLessons.filter(l =>
        progressMap.get(l.id)?.isCompleted
      ).length;

      return {
        unitId: unit.id,
        unitTitle: unit.title,
        totalLessons: unitLessons.length,
        completedLessons,
        percentage: unitLessons.length > 0
          ? (completedLessons / unitLessons.length) * 100
          : 0,
      };
    });

    res.status(200).json({
      success: true,
      data: {
        enrollment,
        unitProgress,
        lessonProgress: progressMap,
      },
    });
  });

  // Get learning stats
  getLearningStats = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user!.id;

    // Get weekly activity
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const weeklyActivity = await prisma.progress.groupBy({
      by: ['updatedAt'],
      where: {
        userId,
        updatedAt: {
          gte: sevenDaysAgo,
        },
      },
      _count: {
        id: true,
      },
    });

    // Get quiz performance
    const quizAttempts = await prisma.quizAttempt.findMany({
      where: {
        userId,
        status: 'COMPLETED',
      },
      select: {
        percentage: true,
        isPassed: true,
      },
    });

    const averageQuizScore = quizAttempts.length > 0
      ? quizAttempts.reduce((sum, a) => sum + (a.percentage?.toNumber() || 0), 0) / quizAttempts.length
      : 0;

    const passedQuizzes = quizAttempts.filter(a => a.isPassed).length;

    res.status(200).json({
      success: true,
      data: {
        weeklyActivity,
        quizStats: {
          totalAttempts: quizAttempts.length,
          passedQuizzes,
          failedQuizzes: quizAttempts.length - passedQuizzes,
          averageScore: averageQuizScore,
          passRate: quizAttempts.length > 0
            ? (passedQuizzes / quizAttempts.length) * 100
            : 0,
        },
      },
    });
  });
}
