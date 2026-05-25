import { Router } from 'express';
import { StudentController } from '../controllers/student.controller';
import { authenticate, authorize } from '../middleware/auth';
import { upload } from '../middleware/upload';
import multer from 'multer';

const router = Router();
const studentController = new StudentController();

// Memory storage for Excel/CSV files
const excelUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = [
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/vnd.ms-excel",
      "text/csv",
      "application/csv",
      "text/plain", // some browsers send CSV as text/plain
    ];
    const ext = file.originalname.split(".").pop()?.toLowerCase();
    if (allowed.includes(file.mimetype) || ["xlsx", "xls", "csv"].includes(ext || "")) {
      cb(null, true);
    } else {
      cb(new Error("Chỉ chấp nhận file .xlsx, .xls hoặc .csv"));
    }
  },
});

/**
 * @route   GET /api/students
 * @desc    Lấy danh sách sinh viên
 * @access  Private
 */
router.get('/', authenticate, studentController.getAll);

/**
 * @route   GET /api/students/code/:studentCode
 * @desc    Lấy chi tiết sinh viên theo mã sinh viên
 * @access  Private
 */
router.get('/code/:studentCode', authenticate, studentController.getByCode);

/**
 * @route   GET /api/students/:id
 * @desc    Lấy chi tiết sinh viên
 * @access  Private
 */
router.get('/:id', authenticate, studentController.getById);

/**
 * @route   POST /api/students
 * @desc    Tạo sinh viên mới
 * @access  Private (Admin)
 */
router.post(
  '/',
  authenticate,
  authorize(['admin']),
  studentController.create
);

/**
 * @route   POST /api/students/import
 * @desc    Import sinh viên từ file Excel
 * @access  Private (Admin)
 */
router.post(
  '/import',
  authenticate,
  authorize(['admin']),
  excelUpload.single('file'),
  (req, res) => studentController.importStudents(req, res)
);

/**
 * @route   PUT /api/students/:id
 * @desc    Cập nhật thông tin sinh viên
 * @access  Private (Admin, Student - chính mình)
 */
router.put('/:id', authenticate, studentController.update);

/**
 * @route   DELETE /api/students/:id
 * @desc    Xoá sinh viên
 * @access  Private (Admin)
 */
router.delete('/:id', authenticate, authorize(['admin']), studentController.delete);

/**
 * @route   POST /api/students/:id/faces
 * @desc    Upload ảnh khuôn mặt
 * @access  Private
 */
router.post(
  '/:id/faces',
  authenticate,
  upload.array('faces', 10),
  studentController.uploadFaces
);

/**
 * @route   GET /api/students/:id/faces
 * @desc    Lấy danh sách ảnh khuôn mặt
 * @access  Private
 */
router.get('/:id/faces', authenticate, studentController.getFaces);

/**
 * @route   DELETE /api/students/:id/faces/:faceId
 * @desc    Xóa ảnh khuôn mặt
 * @access  Private (Admin, Student - chính mình)
 */
router.delete('/:id/faces/:faceId', authenticate, studentController.deleteFace);

export default router;
