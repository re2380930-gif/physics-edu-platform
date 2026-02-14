import { Router } from 'express';
import { MessageController } from '../controllers/message.controller';

const router = Router();
const messageController = new MessageController();

router.get('/conversations', messageController.getConversations);
router.get('/:userId', messageController.getMessages);
router.post('/:userId', messageController.sendMessage);
router.patch('/:id/read', messageController.markAsRead);

export default router;
