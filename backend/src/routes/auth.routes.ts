import { Router } from "express";
import { AuthController } from "../controllers/auth.controller";
import { authenticate } from "../middleware/auth";
import { validateRequest } from "../middleware/validation";
import {
  loginSchema,
  registerSchema,
  sendOtpSchema,
  resendVerificationSchema,
  verifyEmailTokenSchema,
  forgotPasswordSchema,
  verifyResetTokenSchema,
  resetPasswordSchema,
} from "../validators/auth.validator";

const router = Router();
const authController = new AuthController();

/**
 * @route   POST /api/auth/register
 * @desc    Đăng ký tài khoản mới
 * @access  Public
 */
router.post(
  "/register",
  validateRequest(registerSchema),
  authController.register,
);

/**
 * @route   POST /api/auth/send-otp
 * @desc    Gửi mã OTP qua email
 * @access  Public
 */
router.post(
  "/send-otp",
  validateRequest(sendOtpSchema),
  authController.sendEmailOtp,
);

/**
 * @route   POST /api/auth/resend-verification
 * @desc    Gửi lại email xác thực
 * @access  Public
 */
router.post(
  "/resend-verification",
  validateRequest(resendVerificationSchema),
  authController.resendVerificationEmail,
);

/**
 * @route   POST /api/auth/check-email-status
 * @desc    Kiểm tra trạng thái email
 * @access  Public
 */
router.post(
  "/check-email-status",
  validateRequest(sendOtpSchema),
  authController.checkEmailStatus,
);

/**
 * @route   POST /api/auth/verify-email
 * @desc    Xác thực email token
 * @access  Public
 */
router.post(
  "/verify-email",
  validateRequest(verifyEmailTokenSchema),
  authController.verifyEmail,
);

/**
 * @route   POST /api/auth/login
 * @desc    Đăng nhập
 * @access  Public
 */
router.post("/login", validateRequest(loginSchema), authController.login);

/**
 * @route   POST /api/auth/logout
 * @desc    Đăng xuất
 * @access  Private
 */
router.post("/logout", authController.logout);

/**
 * @route   GET /api/auth/me
 * @desc    Lấy thông tin user hiện tại
 * @access  Private
 */
router.get("/me", authController.getCurrentUser);

/**
 * @route   PUT /api/auth/profile
 * @desc    Cập nhật thông tin cá nhân
 * @access  Private
 */
router.put("/profile", authenticate, (req, res) => authController.updateProfile(req, res));

/**
 * @route   POST /api/auth/forgot-password
 * @desc    Gửi email reset password
 * @access  Public
 */
router.post(
  "/forgot-password",
  validateRequest(forgotPasswordSchema),
  authController.sendForgotPasswordEmail,
);

/**
 * @route   POST /api/auth/verify-reset-token
 * @desc    Xác thực token reset password
 * @access  Public
 */
router.post(
  "/verify-reset-token",
  validateRequest(verifyResetTokenSchema),
  authController.verifyResetToken,
);

/**
 * @route   POST /api/auth/reset-password
 * @desc    Reset password với token
 * @access  Public
 */
router.post(
  "/reset-password",
  validateRequest(resetPasswordSchema),
  authController.resetPassword,
);

export default router;
