import { Router } from 'express';
import { ClassController } from '../controllers/class.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validateRequest } from '../middleware/validation';
import { createClassSchema, updateClassSchema } from '../validators/class.validator';

const router = Router();
const classController = new ClassController();

/**
 * @route   GET /api/classes
 * @desc    Lấy danh sách lớp học
 * @access  Private
 */
router.get('/', authenticate, classController.getAll);

/**
 * @route   GET /api/classes/by-code/:classCode
 * @desc    Lấy chi tiết lớp học theo mã lớp
 * @access  Private
 */
router.get('/by-code/:classCode', authenticate, classController.getByClassCode);

/**
 * @route   GET /api/classes/by-name/:className
 * @desc    Lấy chi tiết lớp học theo tên
 * @access  Private
 */
router.get('/by-name/:className', authenticate, classController.getByClassName);

/**
 * @route   GET /api/classes/:id
 * @desc    Lấy chi tiết lớp học
 * @access  Private
 */
router.get('/:id', authenticate, classController.getById);

/**
 * @route   POST /api/classes
 * @desc    Tạo lớp học mới
 * @access  Private (Admin only)
 */
router.post(
  '/',
  authenticate,
  authorize(['admin']),
  validateRequest(createClassSchema),
  classController.create
);

/**
 * @route   PUT /api/classes/:id
 * @desc    Cập nhật thông tin lớp học
 * @access  Private (Admin only)
 */
router.put(
  '/:id',
  authenticate,
  authorize(['admin']),
  validateRequest(updateClassSchema),
  classController.update
);

/**
 * @route   DELETE /api/classes/:id
 * @desc    Xoá lớp học
 * @access  Private (Admin)
 */
router.delete(
  '/:id',
  authenticate,
  authorize(['admin']),
  classController.delete
);

/**
 * @route   POST /api/classes/:id/students
 * @desc    Thêm sinh viên vào lớp
 * @access  Private (Admin, Teacher)
 */
router.post(
  '/:id/students',
  authenticate,
  authorize(['admin', 'teacher']),
  classController.addStudent
);

/**
 * @route   DELETE /api/classes/:classId/students/:studentId
 * @desc    Xoá sinh viên khỏi lớp
 * @access  Private (Admin, Teacher)
 */
router.delete(
  '/:classId/students/:studentId',
  authenticate,
  authorize(['admin', 'teacher']),
  classController.removeStudent
);

export default router;
