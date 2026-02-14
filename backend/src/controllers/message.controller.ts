import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { asyncHandler } from '../middleware/error.middleware';

const prisma = new PrismaClient();

export class MessageController {
  // Get conversations
  getConversations = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user!.id;

    const messages = await prisma.message.findMany({
      where: {
        OR: [
          { senderId: userId },
          { receiverId: userId },
        ],
      },
      include: {
        sender: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatarUrl: true,
          },
        },
        receiver: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatarUrl: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Group by conversation
    const conversations = new Map();

    messages.forEach(msg => {
      const otherUserId = msg.senderId === userId ? msg.receiverId : msg.senderId;
      const otherUser = msg.senderId === userId ? msg.receiver : msg.sender;

      if (!conversations.has(otherUserId)) {
        conversations.set(otherUserId, {
          user: otherUser,
          lastMessage: msg,
          unreadCount: msg.receiverId === userId && !msg.isRead ? 1 : 0,
        });
      } else {
        const conv = conversations.get(otherUserId);
        if (msg.receiverId === userId && !msg.isRead) {
          conv.unreadCount++;
        }
      }
    });

    res.status(200).json({
      success: true,
      data: Array.from(conversations.values()),
    });
  });

  // Get messages with user
  getMessages = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { userId } = req.params;
    const currentUserId = req.user!.id;
    const { page = '1', limit = '50' } = req.query;

    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);
    const skip = (pageNum - 1) * limitNum;

    const messages = await prisma.message.findMany({
      where: {
        OR: [
          { senderId: currentUserId, receiverId: userId },
          { senderId: userId, receiverId: currentUserId },
        ],
      },
      include: {
        sender: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatarUrl: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limitNum,
    });

    res.status(200).json({
      success: true,
      data: messages.reverse(),
    });
  });

  // Send message
  sendMessage = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { userId } = req.params;
    const senderId = req.user!.id;
    const { content, subject, attachments } = req.body;

    const message = await prisma.message.create({
      data: {
        senderId,
        receiverId: userId,
        content,
        subject,
        attachments,
      },
      include: {
        sender: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatarUrl: true,
          },
        },
      },
    });

    // Emit socket event
    const io = req.app.get('io');
    io.to(`user_${userId}`).emit('new_message', message);

    res.status(201).json({
      success: true,
      message: 'Message sent',
      data: message,
    });
  });

  // Mark as read
  markAsRead = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const userId = req.user!.id;

    await prisma.message.updateMany({
      where: {
        id,
        receiverId: userId,
      },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });

    res.status(200).json({
      success: true,
      message: 'Message marked as read',
    });
  });
}
