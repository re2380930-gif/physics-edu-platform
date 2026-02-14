import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';

export const initializeSocketHandlers = (io: Server): void => {
  // Authentication middleware
  io.use(async (socket: Socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      
      if (!token) {
        return next(new Error('Authentication required'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as {
        userId: string;
      };

      socket.data.userId = decoded.userId;
      next();
    } catch (error) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket: Socket) => {
    const userId = socket.data.userId;
    
    console.log(`User connected: ${userId}`);

    // Join user room
    socket.join(`user_${userId}`);

    // Handle typing events
    socket.on('typing', (data: { receiverId: string; isTyping: boolean }) => {
      socket.to(`user_${data.receiverId}`).emit('typing', {
        userId,
        isTyping: data.isTyping,
      });
    });

    // Handle message read
    socket.on('message_read', (data: { messageId: string; senderId: string }) => {
      socket.to(`user_${data.senderId}`).emit('message_read', {
        messageId: data.messageId,
        readBy: userId,
      });
    });

    // Handle notification acknowledgment
    socket.on('notification_received', (data: { notificationId: string }) => {
      // Update notification status in database
    });

    // Handle disconnect
    socket.on('disconnect', () => {
      console.log(`User disconnected: ${userId}`);
    });
  });
};
