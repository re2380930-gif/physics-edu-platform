import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AppError, asyncHandler } from '../middleware/error.middleware';

const prisma = new PrismaClient();

export class LessonController {
  // Get lesson details
  getLesson = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const userId = req.user!.id;

    const lesson = await prisma.lesson.findUnique({
      where: { id },
      include: {
        unit: {
          include: {
            course: true,
          },
        },
        attachments: true,
        quizzes: {
          where: { isPublished: true },
        },
      },
    });

    if (!lesson) {
      throw new AppError('Lesson not found', 404);
    }

    // Check enrollment
    const enrollment = await prisma.enrollment.findFirst({
      where: {
        userId,
        courseId: lesson.unit.courseId,
        isActive: true,
      },
    });

    if (!enrollment && !lesson.isPreview) {
      throw new AppError('You must be enrolled to access this lesson', 403);
    }

    // Get user progress
    const progress = await prisma.progress.findUnique({
      where: {
        userId_lessonId: {
          userId,
          lessonId: id,
        },
      },
    });

    res.status(200).json({
      success: true,
      data: {
        lesson,
        progress,
      },
    });
  });

  // Update progress
  updateProgress = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const userId = req.user!.id;
    const { watchTime, lastPosition, isCompleted } = req.body;

    const lesson = await prisma.lesson.findUnique({
      where: { id },
      include: {
        unit: true,
      },
    });

    if (!lesson) {
      throw new AppError('Lesson not found', 404);
    }

    const progress = await prisma.progress.upsert({
      where: {
        userId_lessonId: {
          userId,
          lessonId: id,
        },
      },
      update: {
        watchTime: watchTime || 0,
        lastPosition: lastPosition || 0,
        isCompleted: isCompleted || false,
        completedAt: isCompleted ? new Date() : undefined,
      },
      create: {
        userId,
        lessonId: id,
        watchTime: watchTime || 0,
        lastPosition: lastPosition || 0,
        isCompleted: isCompleted || false,
        completedAt: isCompleted ? new Date() : null,
      },
    });

    // Update enrollment completion percentage
    if (isCompleted) {
      const courseLessons = await prisma.lesson.count({
        where: {
          unit: {
            courseId: lesson.unit.courseId,
          },
        },
      });

      const completedLessons = await prisma.progress.count({
        where: {
          userId,
          lesson: {
            unit: {
              courseId: lesson.unit.courseId,
            },
          },
          isCompleted: true,
        },
      });

      const completionPercentage = (completedLessons / courseLessons) * 100;

      await prisma.enrollment.updateMany({
        where: {
          userId,
          courseId: lesson.unit.courseId,
        },
        data: {
          completionPercentage,
          isCompleted: completionPercentage === 100,
          completedAt: completionPercentage === 100 ? new Date() : undefined,
        },
      });
    }

    res.status(200).json({
      success: true,
      data: progress,
    });
  });

  // Get attachments
  getAttachments = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const userId = req.user!.id;

    const lesson = await prisma.lesson.findUnique({
      where: { id },
      include: {
        unit: true,
        attachments: true,
      },
    });

    if (!lesson) {
      throw new AppError('Lesson not found', 404);
    }

    // Check enrollment
    const enrollment = await prisma.enrollment.findFirst({
      where: {
        userId,
        courseId: lesson.unit.courseId,
        isActive: true,
      },
    });

    if (!enrollment && !lesson.isPreview) {
      throw new AppError('You must be enrolled to access attachments', 403);
    }

    res.status(200).json({
      success: true,
      data: lesson.attachments,
    });
  });

  // Add bookmark
  addBookmark = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const userId = req.user!.id;
    const { timestamp } = req.body;

    const progress = await prisma.progress.update({
      where: {
        userId_lessonId: {
          userId,
          lessonId: id,
        },
      },
      data: {
        bookmarks: {
          push: timestamp,
        },
      },
    });

    res.status(200).json({
      success: true,
      data: progress,
    });
  });

  // Add note
  addNote = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const userId = req.user!.id;
    const { note } = req.body;

    const progress = await prisma.progress.update({
      where: {
        userId_lessonId: {
          userId,
          lessonId: id,
        },
      },
      data: {
        notes: note,
      },
    });

    res.status(200).json({
      success: true,
      data: progress,
    });
  });
}
