import { Router } from 'express';
import { CertificateController } from '../controllers/certificate.controller';

const router = Router();
const certificateController = new CertificateController();

router.get('/', certificateController.getMyCertificates);
router.get('/:id', certificateController.getCertificate);
router.get('/:id/download', certificateController.downloadCertificate);
router.get('/verify/:number', certificateController.verifyCertificate);

export default router;
