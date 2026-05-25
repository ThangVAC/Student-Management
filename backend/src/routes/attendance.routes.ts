import { Router } from 'express';
import { AttendanceController } from '../controllers/attendance.controller';
import { authenticate, authorize } from '../middleware/auth';
import { upload } from '../middleware/upload';

const router = Router();
const attendanceController = new AttendanceController();

/**
 * @route   POST /api/attendance/sessions
 * @desc    Tạo buổi điểm danh mới
 * @access  Private (Teacher, Admin)
 */
router.post(
  '/sessions',
  authenticate,
  authorize(['teacher', 'admin']),
  attendanceController.createSession
);

/**
 * @route   GET /api/attendance/sessions/:id
 * @desc    Lấy chi tiết buổi điểm danh
 * @access  Private
 */
router.get('/sessions/:id', authenticate, attendanceController.getSession);

/**
 * @route   GET /api/attendance/classes/:classId/sessions
 * @desc    Lấy danh sách buổi điểm danh của lớp
 * @access  Private
 */
router.get('/classes/:classId/sessions', authenticate, attendanceController.getClassSessions);

/**
 * @route   POST /api/attendance/recognize
 * @desc    Điểm danh bằng ảnh (AI)
 * @access  Private (Teacher, Admin)
 */
router.post(
  '/recognize',
  authenticate,
  authorize(['teacher', 'admin']),
  upload.single('photo'),
  attendanceController.recognizeFaces
);

/**
 * @route   GET /api/attendance/reports/class/:classId
 * @desc    Báo cáo thống kê theo lớp
 * @access  Private
 */
router.get('/reports/class/:classId', authenticate, attendanceController.getClassReport);

/**
 * @route   GET /api/attendance/reports/student/:studentId
 * @desc    Báo cáo thống kê theo sinh viên
 * @access  Private
 */
router.get('/reports/student/:studentId', authenticate, attendanceController.getStudentReport);

/**
 * @route   GET /api/attendance/reports/class/:classId/export
 * @desc    Xuất báo cáo lớp ra file Excel/CSV
 * @access  Private
 */
router.get('/reports/class/:classId/export', authenticate, attendanceController.exportClassReport);

/**
 * @route   GET /api/attendance/reports/student/:studentId/export
 * @desc    Xuất báo cáo sinh viên ra file Excel/CSV
 * @access  Private
 */
router.get('/reports/student/:studentId/export', authenticate, attendanceController.exportStudentReport);

/**
 * @route   PUT /api/attendance/records/:recordId/status
 * @desc    Cập nhật trạng thái điểm danh của 1 sinh viên
 * @access  Private (Admin only)
 */
router.put(
  '/records/:recordId/status',
  authenticate,
  authorize(['admin']),
  attendanceController.updateRecordStatus
);

/**
 * @route   POST /api/attendance/manual
 * @desc    Điểm danh thủ công
 * @access  Private (Teacher, Admin)
 */
router.post(
  '/manual',
  authenticate,
  authorize(['teacher', 'admin']),
  attendanceController.manualAttendance
);

/**
 * @route   POST /api/attendance/record-face
 * @desc    Ghi nhận điểm danh cá nhân bằng xác thực khuôn mặt
 * @access  Private (Teacher, Admin)
 */
router.post(
  '/record-face',
  authenticate,
  authorize(['teacher', 'admin']),
  attendanceController.recordFaceAttendance
);

/**
 * @route   PUT /api/attendance/sessions/:id/complete
 * @desc    Hoàn thành buổi điểm danh
 * @access  Private (Teacher, Admin)
 */
router.put(
  '/sessions/:id/complete',
  authenticate,
  authorize(['teacher', 'admin']),
  attendanceController.completeSession
);

/**
 * @route   DELETE /api/attendance/sessions/:id
 * @desc    Xóa buổi điểm danh
 * @access  Private (Teacher, Admin)
 */
router.delete(
  '/sessions/:id',
  authenticate,
  authorize(['teacher', 'admin']),
  attendanceController.deleteSession
);

/**
 * @route   POST /api/attendance/checkout-face
 * @desc    Check-out bằng xác thực khuôn mặt
 * @access  Private (Teacher, Admin)
 */
router.post(
  '/checkout-face',
  authenticate,
  authorize(['teacher', 'admin']),
  attendanceController.checkoutFaceAttendance
);

/**
 * @route   POST /api/attendance/checkout-manual
 * @desc    Check-out thủ công cho nhiều sinh viên
 * @access  Private (Teacher, Admin)
 */
router.post(
  '/checkout-manual',
  authenticate,
  authorize(['teacher', 'admin']),
  attendanceController.manualCheckout
);

export default router;
