import { Router } from 'express';
import authRoutes from './auth.routes';
import classRoutes from './class.routes';
import studentRoutes from './student.routes';
import teacherRoutes from './teacher.routes';
import attendanceRoutes from './attendance.routes';
import userRoutes from './user.routes';
import enrollmentRoutes from './enrollment.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/classes', classRoutes);
router.use('/students', studentRoutes);
router.use('/teachers', teacherRoutes);
router.use('/attendance', attendanceRoutes);
router.use('/users', userRoutes);
router.use('/enrollment', enrollmentRoutes);

export default router;
