import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AppError, asyncHandler } from '../middleware/error.middleware';

const prisma = new PrismaClient();

export class CertificateController {
  // Get my certificates
  getMyCertificates = asyncHandler(async (req: Request, res: Response): Promise<void> => {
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

  // Get certificate details
  getCertificate = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const userId = req.user!.id;

    const certificate = await prisma.certificate.findFirst({
      where: {
        id,
        userId,
      },
      include: {
        course: {
          select: {
            title: true,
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
    });

    if (!certificate) {
      throw new AppError('Certificate not found', 404);
    }

    res.status(200).json({
      success: true,
      data: certificate,
    });
  });

  // Download certificate
  downloadCertificate = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const userId = req.user!.id;

    const certificate = await prisma.certificate.findFirst({
      where: {
        id,
        userId,
      },
    });

    if (!certificate) {
      throw new AppError('Certificate not found', 404);
    }

    // TODO: Generate PDF if not exists
    // For now, return the PDF URL
    res.status(200).json({
      success: true,
      data: {
        downloadUrl: certificate.pdfUrl,
      },
    });
  });

  // Verify certificate (public)
  verifyCertificate = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { number } = req.params;

    const certificate = await prisma.certificate.findUnique({
      where: { certificateNumber: number },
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

    if (!certificate) {
      throw new AppError('Certificate not found', 404);
    }

    res.status(200).json({
      success: true,
      data: {
        isValid: true,
        certificateNumber: certificate.certificateNumber,
        studentName: `${certificate.user.firstName} ${certificate.user.lastName}`,
        courseName: certificate.course.title,
        completionDate: certificate.completionDate,
        grade: certificate.grade,
      },
    });
  });
}
