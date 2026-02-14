import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AppError, asyncHandler } from '../middleware/error.middleware';

const prisma = new PrismaClient();

export class QuizController {
  // Get quiz details
  getQuiz = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const userId = req.user!.id;

    const quiz = await prisma.quiz.findUnique({
      where: { id },
      include: {
        questions: {
          select: {
            id: true,
            questionText: true,
            questionType: true,
            options: true,
            points: true,
            orderIndex: true,
            hint: true,
          },
          orderBy: { orderIndex: 'asc' },
        },
        lesson: {
          include: {
            unit: {
              include: {
                course: true,
              },
            },
          },
        },
      },
    });

    if (!quiz || !quiz.isPublished) {
      throw new AppError('Quiz not found', 404);
    }

    // Check enrollment
    const courseId = quiz.lesson?.unit.courseId || quiz.courseId;
    if (courseId) {
      const enrollment = await prisma.enrollment.findFirst({
        where: {
          userId,
          courseId,
          isActive: true,
        },
      });

      if (!enrollment) {
        throw new AppError('You must be enrolled to access this quiz', 403);
      }
    }

    // Get previous attempts
    const attempts = await prisma.quizAttempt.findMany({
      where: {
        quizId: id,
        userId,
      },
      orderBy: { createdAt: 'desc' },
    });

    res.status(200).json({
      success: true,
      data: {
        quiz,
        attempts,
        attemptsRemaining: quiz.maxAttempts - attempts.length,
      },
    });
  });

  // Start quiz attempt
  startAttempt = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const userId = req.user!.id;

    const quiz = await prisma.quiz.findUnique({
      where: { id },
    });

    if (!quiz || !quiz.isPublished) {
      throw new AppError('Quiz not found', 404);
    }

    // Check previous attempts
    const attemptsCount = await prisma.quizAttempt.count({
      where: {
        quizId: id,
        userId,
      },
    });

    if (attemptsCount >= quiz.maxAttempts) {
      throw new AppError('Maximum attempts reached', 403);
    }

    // Create new attempt
    const attempt = await prisma.quizAttempt.create({
      data: {
        quizId: id,
        userId,
        status: 'IN_PROGRESS',
        maxScore: await this.calculateMaxScore(id),
      },
    });

    res.status(201).json({
      success: true,
      message: 'Quiz attempt started',
      data: {
        attempt,
        timeLimit: quiz.timeLimit,
      },
    });
  });

  // Submit attempt
  submitAttempt = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const { attemptId, answers } = req.body;
    const userId = req.user!.id;

    const attempt = await prisma.quizAttempt.findFirst({
      where: {
        id: attemptId,
        quizId: id,
        userId,
        status: 'IN_PROGRESS',
      },
      include: {
        quiz: true,
      },
    });

    if (!attempt) {
      throw new AppError('Attempt not found or already submitted', 404);
    }

    // Check if time expired
    if (attempt.quiz.timeLimit) {
      const timeSpent = Math.floor((Date.now() - attempt.startedAt.getTime()) / 1000 / 60);
      if (timeSpent > attempt.quiz.timeLimit) {
        await prisma.quizAttempt.update({
          where: { id: attemptId },
          data: { status: 'EXPIRED' },
        });
        throw new AppError('Time limit exceeded', 403);
      }
    }

    // Process answers
    let totalScore = 0;
    const answerRecords = [];

    for (const answer of answers) {
      const question = await prisma.question.findUnique({
        where: { id: answer.questionId },
      });

      if (!question) continue;

      let score = 0;
      let isCorrect = false;

      switch (question.questionType) {
        case 'MULTIPLE_CHOICE':
          const selectedOptions = answer.selectedOptions || [];
          const correctOptions = (question.options as any[])
            .filter((o) => o.isCorrect)
            .map((o) => o.id);
          isCorrect =
            selectedOptions.length === correctOptions.length &&
            selectedOptions.every((id: string) => correctOptions.includes(id));
          score = isCorrect ? question.points : 0;
          break;

        case 'TRUE_FALSE':
          isCorrect = answer.booleanAnswer === question.correctAnswer;
          score = isCorrect ? question.points : 0;
          break;

        case 'SHORT_ANSWER':
        case 'ESSAY':
          // Manual grading required
          score = 0;
          break;
      }

      totalScore += score;

      answerRecords.push({
        attemptId,
        questionId: answer.questionId,
        selectedOptions: answer.selectedOptions,
        textAnswer: answer.textAnswer,
        booleanAnswer: answer.booleanAnswer,
        score,
        maxScore: question.points,
        isCorrect,
      });
    }

    // Save answers
    await prisma.answer.createMany({
      data: answerRecords,
    });

    // Calculate percentage
    const percentage = (totalScore / attempt.maxScore) * 100;
    const isPassed = percentage >= attempt.quiz.passingScore;

    // Update attempt
    const updatedAttempt = await prisma.quizAttempt.update({
      where: { id: attemptId },
      data: {
        status: 'COMPLETED',
        submittedAt: new Date(),
        totalScore,
        percentage,
        isPassed,
        timeSpent: Math.floor((Date.now() - attempt.startedAt.getTime()) / 1000),
      },
    });

    res.status(200).json({
      success: true,
      message: 'Quiz submitted successfully',
      data: {
        attempt: updatedAttempt,
        score: totalScore,
        maxScore: attempt.maxScore,
        percentage,
        isPassed,
      },
    });
  });

  // Get attempt details
  getAttempt = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { attemptId } = req.params;
    const userId = req.user!.id;

    const attempt = await prisma.quizAttempt.findFirst({
      where: {
        id: attemptId,
        userId,
      },
      include: {
        quiz: true,
        answers: {
          include: {
            question: true,
          },
        },
      },
    });

    if (!attempt) {
      throw new AppError('Attempt not found', 404);
    }

    res.status(200).json({
      success: true,
      data: attempt,
    });
  });

  // Get results
  getResults = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { attemptId } = req.params;
    const userId = req.user!.id;

    const attempt = await prisma.quizAttempt.findFirst({
      where: {
        id: attemptId,
        userId,
        status: 'COMPLETED',
      },
      include: {
        quiz: true,
        answers: {
          include: {
            question: true,
          },
        },
      },
    });

    if (!attempt) {
      throw new AppError('Results not found', 404);
    }

    res.status(200).json({
      success: true,
      data: {
        attempt,
        answers: attempt.answers,
      },
    });
  });

  // Helper method
  private async calculateMaxScore(quizId: string): Promise<number> {
    const questions = await prisma.question.findMany({
      where: { quizId },
      select: { points: true },
    });

    return questions.reduce((sum, q) => sum + q.points, 0);
  }
}
