import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AppError, asyncHandler } from '../middleware/error.middleware';

const prisma = new PrismaClient();

export class PaymentController {
  // Create payment intent
  createPaymentIntent = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { courseId, paymentMethod } = req.body;
    const userId = req.user!.id;

    const course = await prisma.course.findUnique({
      where: { id: courseId },
    });

    if (!course || !course.isPublished || course.isDeleted) {
      throw new AppError('Course not found', 404);
    }

    // Check if already enrolled
    const existingEnrollment = await prisma.enrollment.findFirst({
      where: {
        userId,
        courseId,
      },
    });

    if (existingEnrollment) {
      throw new AppError('You are already enrolled in this course', 409);
    }

    const amount = course.discountPrice || course.price;

    // Create payment record
    const payment = await prisma.payment.create({
      data: {
        userId,
        courseId,
        amount,
        currency: 'EGP',
        paymentType: 'COURSE',
        paymentMethod,
        status: 'PENDING',
      },
    });

    // TODO: Integrate with actual payment gateway (Paymob, Fawry, etc.)
    // For now, return mock payment URL
    const paymentUrl = `/api/payments/confirm?paymentId=${payment.id}`;

    res.status(200).json({
      success: true,
      message: 'Payment intent created',
      data: {
        paymentId: payment.id,
        amount,
        currency: 'EGP',
        paymentUrl,
      },
    });
  });

  // Confirm payment
  confirmPayment = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { paymentId, transactionId } = req.body;

    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
    });

    if (!payment) {
      throw new AppError('Payment not found', 404);
    }

    if (payment.status !== 'PENDING') {
      throw new AppError('Payment already processed', 400);
    }

    // Update payment status
    const updatedPayment = await prisma.payment.update({
      where: { id: paymentId },
      data: {
        status: 'COMPLETED',
        transactionId,
        paidAt: new Date(),
        invoiceNumber: `INV-${Date.now()}`,
      },
    });

    // Create enrollment
    const enrollment = await prisma.enrollment.create({
      data: {
        userId: payment.userId,
        courseId: payment.courseId!,
        paymentId: payment.id,
        enrollmentType: 'SINGLE',
      },
    });

    // Update course enrollment count
    await prisma.course.update({
      where: { id: payment.courseId! },
      data: {
        enrollmentCount: { increment: 1 },
      },
    });

    // Create notification
    await prisma.notification.create({
      data: {
        userId: payment.userId,
        title: 'Enrollment Successful',
        content: `You have successfully enrolled in the course.`,
        type: 'COURSE_UPDATE',
        relatedId: payment.courseId,
        relatedType: 'COURSE',
      },
    });

    res.status(200).json({
      success: true,
      message: 'Payment confirmed and enrollment created',
      data: {
        payment: updatedPayment,
        enrollment,
      },
    });
  });

  // Get payment history
  getPaymentHistory = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user!.id;
    const { page = '1', limit = '10' } = req.query;

    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);
    const skip = (pageNum - 1) * limitNum;

    const [payments, total] = await Promise.all([
      prisma.payment.findMany({
        where: { userId },
        include: {
          course: {
            select: {
              title: true,
              thumbnailUrl: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limitNum,
      }),
      prisma.payment.count({ where: { userId } }),
    ]);

    res.status(200).json({
      success: true,
      data: payments,
      meta: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  });

  // Get payment details
  getPaymentDetails = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const userId = req.user!.id;

    const payment = await prisma.payment.findFirst({
      where: {
        id,
        userId,
      },
      include: {
        course: {
          select: {
            title: true,
            thumbnailUrl: true,
          },
        },
      },
    });

    if (!payment) {
      throw new AppError('Payment not found', 404);
    }

    res.status(200).json({
      success: true,
      data: payment,
    });
  });

  // Request refund
  requestRefund = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const { reason } = req.body;
    const userId = req.user!.id;

    const payment = await prisma.payment.findFirst({
      where: {
        id,
        userId,
        status: 'COMPLETED',
      },
      include: {
        course: true,
      },
    });

    if (!payment) {
      throw new AppError('Payment not found or not eligible for refund', 404);
    }

    // Check if within refund period (7 days)
    const paymentDate = new Date(payment.paidAt!);
    const daysSincePayment = Math.floor((Date.now() - paymentDate.getTime()) / (1000 * 60 * 60 * 24));

    if (daysSincePayment > 7) {
      throw new AppError('Refund period has expired', 400);
    }

    // Check if course progress is less than 20%
    const enrollment = await prisma.enrollment.findFirst({
      where: {
        userId,
        courseId: payment.courseId,
      },
    });

    if (enrollment && enrollment.completionPercentage > 20) {
      throw new AppError('Cannot refund - course progress exceeds 20%', 400);
    }

    // Update payment status
    await prisma.payment.update({
      where: { id },
      data: {
        status: 'REFUNDED',
        refundedAmount: payment.amount,
        refundedAt: new Date(),
        refundReason: reason,
      },
    });

    // Deactivate enrollment
    await prisma.enrollment.updateMany({
      where: {
        userId,
        courseId: payment.courseId,
      },
      data: {
        isActive: false,
      },
    });

    res.status(200).json({
      success: true,
      message: 'Refund processed successfully',
    });
  });
}
