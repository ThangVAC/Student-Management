import { Router } from 'express';
import { UserController } from '../controllers/user.controller';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();
const userController = new UserController();

/**
 * @route   GET /api/users
 * @desc    Get all users (admin only)
 * @access  Private (Admin)
 */
router.get(
  '/',
  authenticate,
  authorize(['admin']),
  userController.getAll
);

/**
 * @route   POST /api/users
 * @desc    Create new user (admin only)
 * @access  Private (Admin)
 */
router.post(
  '/',
  authenticate,
  authorize(['admin']),
  userController.create
);

/**
 * @route   PUT /api/users/:id
 * @desc    Update user (admin only)
 * @access  Private (Admin)
 */
router.put(
  '/:id',
  authenticate,
  authorize(['admin']),
  userController.update
);

/**
 * @route   DELETE /api/users/:id
 * @desc    Delete/deactivate user (admin only)
 * @access  Private (Admin)
 */
router.delete(
  '/:id',
  authenticate,
  authorize(['admin']),
  userController.delete
);

export default router;
