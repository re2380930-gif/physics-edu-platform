import { Router } from 'express';
import { UploadController } from '../controllers/upload.controller';

const router = Router();
const uploadController = new UploadController();

router.post('/image', uploadController.uploadImage);
router.post('/video', uploadController.uploadVideo);
router.post('/document', uploadController.uploadDocument);
router.delete('/:key', uploadController.deleteFile);

export default router;
