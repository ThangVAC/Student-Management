import { Router } from 'express';
import { TeacherController } from '../controllers/teacher.controller';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();
const teacherController = new TeacherController();

router.get('/', authenticate, teacherController.getAll);
router.get('/:id', authenticate, teacherController.getById);
router.post('/', authenticate, authorize(['admin']), teacherController.create);
router.put('/:id', authenticate, teacherController.update);
router.delete('/:id', authenticate, authorize(['admin']), teacherController.delete);

export default router;
