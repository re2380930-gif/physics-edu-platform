import { Request, Response } from 'express';
import { validationResult } from 'express-validator';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';
import { AppError, asyncHandler } from '../middleware/error.middleware';
import { UserRole } from '../types';

const prisma = new PrismaClient();

export class AuthController {
  // Register new student
  register = asyncHandler(async (req: Request, res: Response): Promise<void> => {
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
      firstName,
      secondName,
      thirdName,
      lastName,
      email,
      password,
      phone,
      grade,
      gender,
      governorate,
      parentName,
      parentPhone,
      relationship,
    } = req.body;

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      throw new AppError('Email already registered', 409);
    }

    // Hash password
    const salt = await bcrypt.genSalt(12);
    const passwordHash = await bcrypt.hash(password, salt);

    // Create user
    const user = await prisma.user.create({
      data: {
        firstName,
        secondName,
        thirdName,
        lastName,
        email,
        passwordHash,
        phone,
        grade,
        gender,
        governorate,
        parentName,
        parentPhone,
        relationship,
        role: UserRole.STUDENT,
      },
      select: {
        id: true,
        firstName: true,
        secondName: true,
        lastName: true,
        email: true,
        role: true,
        emailVerified: true,
        createdAt: true,
      },
    });

    // Generate verification token
    const verificationToken = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET as string,
      { expiresIn: '24h' }
    );

    // TODO: Send verification email

    // Generate tokens
    const tokens = this.generateTokens(user.id, user.email, user.role);

    res.status(201).json({
      success: true,
      message: 'Registration successful. Please verify your email.',
      data: {
        user,
        tokens,
        verificationToken, // Remove in production, for testing only
      },
    });
  });

  // Register new teacher
  registerTeacher = asyncHandler(async (req: Request, res: Response): Promise<void> => {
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
      firstName,
      secondName,
      thirdName,
      lastName,
      email,
      password,
      phone,
      specialization,
      bio,
    } = req.body;

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      throw new AppError('Email already registered', 409);
    }

    // Hash password
    const salt = await bcrypt.genSalt(12);
    const passwordHash = await bcrypt.hash(password, salt);

    // Create teacher (pending approval)
    const user = await prisma.user.create({
      data: {
        firstName,
        secondName,
        thirdName,
        lastName,
        email,
        passwordHash,
        phone,
        specialization,
        bio,
        role: UserRole.TEACHER,
        isActive: false, // Requires admin approval
      },
      select: {
        id: true,
        firstName: true,
        secondName: true,
        lastName: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    res.status(201).json({
      success: true,
      message: 'Teacher registration successful. Your account is pending approval.',
      data: { user },
    });
  });

  // Login
  login = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
      });
      return;
    }

    const { email, password, rememberMe } = req.body;

    // Find user
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      throw new AppError('Invalid email or password', 401);
    }

    // Check if account is active
    if (!user.isActive) {
      throw new AppError('Account is deactivated. Please contact support.', 401);
    }

    // Check if account is locked
    if (user.lockedUntil && user.lockedUntil > new Date()) {
      throw new AppError(
        `Account is locked. Please try again after ${user.lockedUntil.toISOString()}`,
        423
      );
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);

    if (!isPasswordValid) {
      // Increment login attempts
      await prisma.user.update({
        where: { id: user.id },
        data: {
          loginAttempts: { increment: 1 },
          lockedUntil:
            user.loginAttempts >= 4
              ? new Date(Date.now() + 30 * 60 * 1000) // Lock for 30 minutes
              : undefined,
        },
      });

      throw new AppError('Invalid email or password', 401);
    }

    // Reset login attempts and update last login
    await prisma.user.update({
      where: { id: user.id },
      data: {
        loginAttempts: 0,
        lockedUntil: null,
        lastLogin: new Date(),
      },
    });

    // Create session
    const sessionToken = uuidv4();
    await prisma.userSession.create({
      data: {
        userId: user.id,
        token: sessionToken,
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
        expiresAt: rememberMe
          ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days
          : new Date(Date.now() + 24 * 60 * 60 * 1000), // 1 day
      },
    });

    // Generate tokens
    const tokens = this.generateTokens(user.id, user.email, user.role, rememberMe);

    // Get user profile
    const userProfile = await prisma.user.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        firstName: true,
        secondName: true,
        lastName: true,
        email: true,
        phone: true,
        avatarUrl: true,
        role: true,
        grade: true,
        emailVerified: true,
        phoneVerified: true,
      },
    });

    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        user: userProfile,
        tokens,
        sessionToken,
      },
    });
  });

  // Logout
  logout = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const authHeader = req.headers.authorization;
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      
      // Revoke session
      await prisma.userSession.updateMany({
        where: { token },
        data: { isRevoked: true },
      });
    }

    res.status(200).json({
      success: true,
      message: 'Logout successful',
    });
  });

  // Refresh token
  refreshToken = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      throw new AppError('Refresh token is required', 400);
    }

    try {
      const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET as string) as {
        userId: string;
        email: string;
        role: UserRole;
      };

      // Check if user exists and is active
      const user = await prisma.user.findUnique({
        where: { id: decoded.userId, isActive: true },
      });

      if (!user) {
        throw new AppError('User not found', 404);
      }

      // Generate new tokens
      const tokens = this.generateTokens(user.id, user.email, user.role);

      res.status(200).json({
        success: true,
        message: 'Token refreshed successfully',
        data: { tokens },
      });
    } catch (error) {
      throw new AppError('Invalid refresh token', 401);
    }
  });

  // Forgot password
  forgotPassword = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
      });
      return;
    }

    const { email } = req.body;

    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      // Don't reveal if email exists
      res.status(200).json({
        success: true,
        message: 'If an account exists with this email, you will receive password reset instructions.',
      });
      return;
    }

    // Generate reset token
    const resetToken = jwt.sign(
      { userId: user.id },
      process.env.JWT_SECRET as string,
      { expiresIn: '1h' }
    );

    // TODO: Send reset email

    res.status(200).json({
      success: true,
      message: 'If an account exists with this email, you will receive password reset instructions.',
      data: {
        resetToken, // Remove in production, for testing only
      },
    });
  });

  // Reset password
  resetPassword = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
      });
      return;
    }

    const { token, password } = req.body;

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as {
        userId: string;
      };

      // Hash new password
      const salt = await bcrypt.genSalt(12);
      const passwordHash = await bcrypt.hash(password, salt);

      // Update password
      await prisma.user.update({
        where: { id: decoded.userId },
        data: { passwordHash },
      });

      res.status(200).json({
        success: true,
        message: 'Password reset successful. Please login with your new password.',
      });
    } catch (error) {
      throw new AppError('Invalid or expired reset token', 400);
    }
  });

  // Change password
  changePassword = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
      });
      return;
    }

    const { currentPassword, newPassword } = req.body;
    const userId = req.user!.id;

    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new AppError('User not found', 404);
    }

    // Verify current password
    const isPasswordValid = await bcrypt.compare(currentPassword, user.passwordHash);

    if (!isPasswordValid) {
      throw new AppError('Current password is incorrect', 401);
    }

    // Hash new password
    const salt = await bcrypt.genSalt(12);
    const passwordHash = await bcrypt.hash(newPassword, salt);

    // Update password
    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    });

    res.status(200).json({
      success: true,
      message: 'Password changed successfully',
    });
  });

  // Verify email
  verifyEmail = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { token } = req.params;

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as {
        userId: string;
        email: string;
      };

      await prisma.user.update({
        where: { id: decoded.userId },
        data: {
          emailVerified: true,
          emailVerifiedAt: new Date(),
        },
      });

      res.status(200).json({
        success: true,
        message: 'Email verified successfully',
      });
    } catch (error) {
      throw new AppError('Invalid or expired verification token', 400);
    }
  });

  // Resend verification email
  resendVerification = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { email } = req.body;

    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      res.status(200).json({
        success: true,
        message: 'If an account exists with this email, you will receive verification instructions.',
      });
      return;
    }

    if (user.emailVerified) {
      throw new AppError('Email is already verified', 400);
    }

    // Generate new verification token
    const verificationToken = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET as string,
      { expiresIn: '24h' }
    );

    // TODO: Send verification email

    res.status(200).json({
      success: true,
      message: 'Verification email sent successfully',
      data: {
        verificationToken, // Remove in production, for testing only
      },
    });
  });

  // Get current user
  getCurrentUser = asyncHandler(async (req: Request, res: Response): Promise<void> => {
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

  // Helper method to generate tokens
  private generateTokens(
    userId: string,
    email: string,
    role: UserRole,
    rememberMe: boolean = false
  ) {
    const accessToken = jwt.sign(
      { userId, email, role },
      process.env.JWT_SECRET as string,
      { expiresIn: '1h' }
    );

    const refreshToken = jwt.sign(
      { userId, email, role },
      process.env.JWT_REFRESH_SECRET as string,
      { expiresIn: rememberMe ? '30d' : '7d' }
    );

    return {
      accessToken,
      refreshToken,
      expiresIn: 3600, // 1 hour in seconds
    };
  }
}
