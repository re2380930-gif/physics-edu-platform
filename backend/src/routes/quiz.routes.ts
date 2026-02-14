import { Router } from 'express';
import { QuizController } from '../controllers/quiz.controller';

const router = Router();
const quizController = new QuizController();

router.get('/:id', quizController.getQuiz);
router.post('/:id/start', quizController.startAttempt);
router.post('/:id/submit', quizController.submitAttempt);
router.get('/attempt/:attemptId', quizController.getAttempt);
router.get('/attempt/:attemptId/results', quizController.getResults);

export default router;
