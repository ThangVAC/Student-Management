import { Router } from 'express';
import { EnrollmentController } from '../controllers/enrollment.controller';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();
const enrollmentController = new EnrollmentController();

/**
 * @route   GET /api/enrollment/available-classes
 * @desc    Get available classes with enrollment status
 * @access  Private (Student)
 */
router.get(
  '/available-classes',
  authenticate,
  authorize(['student']),
  (req, res) => enrollmentController.getAvailableClasses(req, res)
);

/**
 * @route   POST /api/enrollment/register
 * @desc    Student registers for a class
 * @access  Private (Student)
 */
router.post(
  '/register',
  authenticate,
  authorize(['student']),
  (req, res) => enrollmentController.registerClass(req, res)
);

/**
 * @route   GET /api/enrollment/my-classes
 * @desc    Get student's enrolled classes
 * @access  Private (Student)
 */
router.get(
  '/my-classes',
  authenticate,
  authorize(['student']),
  (req, res) => enrollmentController.getMyClasses(req, res)
);

/**
 * @route   GET /api/enrollment/pending/:classId
 * @desc    Get pending enrollments for a class
 * @access  Private (Teacher, Admin)
 */
router.get(
  '/pending/:classId',
  authenticate,
  authorize(['teacher', 'admin']),
  (req, res) => enrollmentController.getPendingEnrollments(req, res)
);

/**
 * @route   PUT /api/enrollment/:enrollmentId/approve
 * @desc    Approve or reject enrollment
 * @access  Private (Teacher, Admin)
 */
router.put(
  '/:enrollmentId/approve',
  authenticate,
  authorize(['teacher', 'admin']),
  (req, res) => enrollmentController.approveEnrollment(req, res)
);

export default router;
