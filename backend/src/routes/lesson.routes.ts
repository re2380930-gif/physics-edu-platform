import { Router } from 'express';
import { LessonController } from '../controllers/lesson.controller';

const router = Router();
const lessonController = new LessonController();

router.get('/:id', lessonController.getLesson);
router.post('/:id/progress', lessonController.updateProgress);
router.get('/:id/attachments', lessonController.getAttachments);
router.post('/:id/bookmark', lessonController.addBookmark);
router.post('/:id/note', lessonController.addNote);

export default router;
