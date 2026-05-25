import { Request, Response } from "express";
import { AuthRequest } from "../middleware/auth";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "../models/User";
import { Role } from "../models/Role";
import { Student } from "../models/Student";
import logger from "../utils/logger";
import { userService } from "../services/userService";
import { emailVerificationService } from "../services/emailVerificationService";
import { forgotPasswordService } from "../services/forgotPasswordService";

export class AuthController {
  /**
   * Đăng ký tài khoản mới
   */
  async register(req: Request, res: Response) {
    try {
      const {
        username,
        email,
        password,
        fullName,
        phone,
        roleName,
        // Student fields
        studentCode,
        dateOfBirth,
        gender,
        address,
        enrollmentYear,
        major,
        // Teacher fields
        teacherCode,
        department,
        specialization,
        bio,
      } = req.body;

      logger.info("Registration attempt:", {
        username,
        email,
        fullName,
        phone,
        roleName,
        hasPassword: !!password,
      });

      // Validate required fields
      if (!username || !email || !password || !fullName) {
        logger.warn("Registration failed: Missing required fields", {
          hasUsername: !!username,
          hasEmail: !!email,
          hasPassword: !!password,
          hasFullName: !!fullName,
        });
        return res.status(400).json({
          message: "Thiếu thông tin bắt buộc",
          details: {
            username: !username ? "Tên đăng nhập là bắt buộc" : undefined,
            email: !email ? "Email là bắt buộc" : undefined,
            password: !password ? "Mật khẩu là bắt buộc" : undefined,
            fullName: !fullName ? "Họ tên là bắt buộc" : undefined,
          },
        });
      }

      // Sử dụng UserService để tạo user với đầy đủ student/teacher info
      const user = await userService.createUser({
        username,
        email,
        password,
        fullName,
        phone,
        roleName: roleName || "student",
        // Student fields
        studentCode,
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined,
        gender,
        address,
        enrollmentYear: enrollmentYear ? parseInt(enrollmentYear) : undefined,
        major,
        // Teacher fields
        teacherCode,
        department,
        specialization,
        bio,
      });

      logger.info(`User registered successfully: ${email}, role: ${roleName}`);

      // Gửi email xác thực
      try {
        await emailVerificationService.sendVerificationEmail(
          user.id,
          user.email,
          user.fullName,
        );
        logger.info(`Verification email sent to ${email}`);
      } catch (emailError) {
        logger.error("Failed to send verification email:", emailError);
        // Không throw error vì user đã được tạo, chỉ log lỗi
      }

      res.status(201).json({
        message:
          "Đăng ký thành công. Vui lòng kiểm tra email để xác thực tài khoản.",
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          fullName: user.fullName,
          role: (user as any).role?.name,
          student: (user as any).student,
          teacher: (user as any).teacher,
          isActive: user.isActive,
        },
      });
    } catch (error: any) {
      logger.error("Register error:", error);

      // Pass through specific error messages from userService
      if (error.message) {
        // Check for specific validation errors
        if (
          error.message.includes("đã tồn tại trong hệ thống") ||
          error.message.includes("Email đã tồn tại") ||
          error.message.includes("Tên đăng nhập đã tồn tại") ||
          error.message.includes("Số điện thoại đã tồn tại") ||
          error.message.includes("không hợp lệ") ||
          error.message.includes("Mật khẩu phải")
        ) {
          return res.status(400).json({
            message: error.message,
          });
        }
      }

      // Handle specific database errors
      if (error.name === "SequelizeUniqueConstraintError") {
        return res.status(400).json({
          message: "Email hoặc tên đăng nhập đã tồn tại",
        });
      }

      if (error.name === "SequelizeValidationError") {
        return res.status(400).json({
          message: "Dữ liệu không hợp lệ",
          errors: error.errors?.map((e: any) => e.message),
        });
      }

      res.status(500).json({
        message: "Lỗi khi đăng ký",
        error:
          process.env.NODE_ENV === "development" ? error.message : undefined,
      });
    }
  }

  /**
   * Đăng nhập
   */
  async login(req: Request, res: Response) {
    try {
      const { email, password, usernameOrEmail } = req.body;

      // Support both old API (email field) and new API (usernameOrEmail field)
      const loginIdentifier = usernameOrEmail || email;

      logger.info(`Login attempt with: ${loginIdentifier}`);

      // Check if it's email or username
      const isEmail = loginIdentifier.includes("@");

      // Find user by email or username
      const user = await User.findOne({
        where: isEmail
          ? { email: loginIdentifier }
          : { username: loginIdentifier },
        include: [
          { model: Role, as: "role" },
          { model: Student, as: "student", attributes: ["studentCode", "major"] },
        ],
      });

      if (!user) {
        logger.warn(`Login failed: User not found for ${loginIdentifier}`);
        return res
          .status(401)
          .json({ message: "Tên đăng nhập/Email hoặc mật khẩu không đúng" });
      }

      // Verify password
      const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
      if (!isPasswordValid) {
        logger.warn(`Login failed: Invalid password for ${loginIdentifier}`);
        return res
          .status(401)
          .json({ message: "Tên đăng nhập/Email hoặc mật khẩu không đúng" });
      }

      // Check if user is active
      if (!user.isActive) {
        logger.warn(`Login failed: Inactive account for email ${email}`);
        return res.status(403).json({
          message:
            "Tài khoản chưa được xác thực email. Vui lòng kiểm tra email và xác thực tài khoản.",
        });
      }

      // Update last login
      await user.update({ lastLogin: new Date() });

      // Generate token
      const token = jwt.sign(
        { id: user.id, email: user.email, role: (user as any).role.name },
        process.env.JWT_SECRET || "secret",
        { expiresIn: "7d" },
      );

      logger.info(
        `User logged in successfully: ${email}, role: ${(user as any).role.name}`,
      );

      const responseData = {
        message: "Đăng nhập thành công",
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          fullName: user.fullName,
          role: (user as any).role.name,
          studentCode: (user as any).student?.studentCode ?? null,
          major: (user as any).student?.major ?? null,
        },
        token,
      };

      logger.info(`Sending login response for ${email}:`, {
        userId: user.id,
        role: (user as any).role.name,
      });

      res.json(responseData);
    } catch (error: any) {
      logger.error("Login error:", error);
      res
        .status(500)
        .json({ message: "Lỗi khi đăng nhập", error: error.message });
    }
  }

  /**
   * Đăng xuất
   */
  async logout(req: Request, res: Response) {
    // With JWT, logout is handled on client side by removing token
    res.json({ message: "Đăng xuất thành công" });
  }

  /**
   * Lấy thông tin user hiện tại
   */
  async getCurrentUser(req: Request, res: Response) {
    try {
      const token = req.headers.authorization?.split(" ")[1];
      if (!token) {
        return res.status(401).json({ message: "Chưa đăng nhập" });
      }

      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET || "secret",
      ) as any;
      const user = await User.findByPk(decoded.id, {
        include: [
          { model: Role, as: "role" },
          { model: Student, as: "student", attributes: ["studentCode", "major"] },
        ],
        attributes: { exclude: ["passwordHash"] },
      });

      if (!user) {
        return res.status(404).json({ message: "User không tồn tại" });
      }

      res.json({
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          fullName: user.fullName,
          role: (user as any).role?.name,
          studentCode: (user as any).student?.studentCode ?? null,
          major: (user as any).student?.major ?? null,
        },
      });
    } catch (error: any) {
      res.status(401).json({ message: "Token không hợp lệ" });
    }
  }

  /**
   * Gửi mã OTP tới email
   */
  async sendEmailOtp(req: Request, res: Response) {
    try {
      const { email } = req.body;
      await emailVerificationService.sendCode(email);
      res.json({ message: "Đã gửi mã OTP tới email" });
    } catch (error: any) {
      logger.error("Send OTP error:", error);
      res
        .status(500)
        .json({ message: "Không gửi được mã OTP", error: error.message });
    }
  }

  /**
   * Gửi lại email xác thực
   */
  async resendVerificationEmail(req: Request, res: Response) {
    try {
      const { email } = req.body;

      if (!email) {
        return res.status(400).json({ message: "Email là bắt buộc" });
      }

      // Tìm user theo email
      const user = await User.findOne({ where: { email } });
      if (!user) {
        return res
          .status(404)
          .json({ message: "Không tìm thấy tài khoản với email này" });
      }

      // Kiểm tra nếu đã active
      if (user.isActive) {
        return res.status(400).json({ message: "Tài khoản đã được xác thực" });
      }

      // Gửi lại email xác thực (token cũ sẽ bị thay thế)
      await emailVerificationService.resendVerificationEmail(
        user.id,
        user.email,
        user.fullName,
      );

      res.json({
        message: "Email xác thực đã được gửi lại. Vui lòng kiểm tra hộp thư.",
      });
    } catch (error: any) {
      logger.error("Resend verification email error:", error);
      res.status(500).json({
        message: "Không thể gửi lại email xác thực",
        error: error.message,
      });
    }
  }

  /**
   * Kiểm tra trạng thái email
   */
  async checkEmailStatus(req: Request, res: Response) {
    try {
      const { email } = req.body;

      if (!email) {
        return res.status(400).json({ message: "Email là bắt buộc" });
      }

      // Tìm user theo email
      const user = await User.findOne({ where: { email } });
      if (!user) {
        return res
          .status(404)
          .json({ message: "Không tìm thấy tài khoản với email này" });
      }

      // Kiểm tra nếu đã active
      if (user.isActive) {
        return res.status(400).json({ message: "Tài khoản đã được kích hoạt" });
      }

      res.json({
        message: "Email hợp lệ và chờ xác thực",
        isActive: user.isActive,
      });
    } catch (error: any) {
      logger.error("Check email status error:", error);
      res.status(500).json({
        message: "Không thể kiểm tra trạng thái email",
        error: error.message,
      });
    }
  }

  /**
   * Xác thực email token
   */
  async verifyEmail(req: Request, res: Response) {
    try {
      const { token } = req.body;

      if (!token) {
        return res.status(400).json({ message: "Token là bắt buộc" });
      }

      // Gọi service để verify token
      const isVerified = await emailVerificationService.verifyEmailToken(token);

      if (!isVerified) {
        return res.status(400).json({
          message:
            "Token không hợp lệ hoặc đã hết hạn. Vui lòng yêu cầu gửi lại email xác thực.",
        });
      }

      res.json({
        message:
          "Xác thực email thành công! Tài khoản của bạn đã được kích hoạt.",
      });
    } catch (error: any) {
      logger.error("Verify email token error:", error);
      res.status(500).json({
        message: "Không thể xác thực email",
        error: error.message,
      });
    }
  }

  /**
   * Gửi email reset password
   */
  async sendForgotPasswordEmail(req: Request, res: Response) {
    try {
      const { email } = req.body;

      if (!email) {
        return res.status(400).json({ message: "Email là bắt buộc" });
      }

      // Gọi service để gửi email
      await forgotPasswordService.sendResetPasswordEmail(email);

      res.json({
        message: "Email hướng dẫn đặt lại mật khẩu đã được gửi.",
      });
    } catch (error: any) {
      logger.error("Send forgot password email error:", error);

      // Xử lý error cụ thể cho email không tồn tại
      if (error.message.includes("không tồn tại")) {
        return res.status(404).json({
          message: error.message,
        });
      }

      res.status(500).json({
        message: "Không thể gửi email đặt lại mật khẩu",
        error: error.message,
      });
    }
  }

  /**
   * Xác thực token reset password
   */
  async verifyResetToken(req: Request, res: Response) {
    try {
      const { token } = req.body;

      if (!token) {
        return res.status(400).json({ message: "Token là bắt buộc" });
      }

      const result = await forgotPasswordService.verifyResetToken(token);

      if (!result.valid) {
        return res.status(400).json({
          message: "Token không hợp lệ hoặc đã hết hạn",
        });
      }

      res.json({
        message: "Token hợp lệ",
        email: result.email,
      });
    } catch (error: any) {
      logger.error("Verify reset token error:", error);
      res.status(500).json({
        message: "Không thể xác thực token",
        error: error.message,
      });
    }
  }

  /**
   * Reset password với token
   */
  async resetPassword(req: Request, res: Response) {
    try {
      const { token, newPassword } = req.body;

      if (!token || !newPassword) {
        return res.status(400).json({
          message: "Token và mật khẩu mới là bắt buộc",
        });
      }

      if (newPassword.length < 6) {
        return res.status(400).json({
          message: "Mật khẩu phải có ít nhất 6 ký tự",
        });
      }

      await forgotPasswordService.resetPassword(token, newPassword);

      res.json({
        message:
          "Đặt lại mật khẩu thành công. Bạn có thể đăng nhập ngay bây giờ.",
      });
    } catch (error: any) {
      logger.error("Reset password error:", error);

      if (error.message.includes("Token không hợp lệ")) {
        return res.status(400).json({
          message: error.message,
        });
      }

      res.status(500).json({
        message: "Không thể đặt lại mật khẩu",
        error: error.message,
      });
    }
  }

  /**
   * Cập nhật thông tin cá nhân (user tự cập nhật)
   */
  async updateProfile(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ message: "Chưa xác thực" });
      }

      const { fullName, newPassword, currentPassword } = req.body;

      const user = await User.findByPk(userId);
      if (!user) {
        return res.status(404).json({ message: "Người dùng không tồn tại" });
      }

      const updates: any = {};

      if (fullName) {
        updates.fullName = fullName;
      }

      if (newPassword) {
        if (!currentPassword) {
          return res.status(400).json({ message: "Vui lòng nhập mật khẩu hiện tại" });
        }
        const isValid = await bcrypt.compare(currentPassword, user.passwordHash);
        if (!isValid) {
          return res.status(400).json({ message: "Mật khẩu hiện tại không đúng" });
        }
        updates.passwordHash = await bcrypt.hash(newPassword, 10);
      }

      await user.update(updates);

      const updated = await User.findByPk(userId, {
        include: [
          { model: Role, as: "role" },
          { model: Student, as: "student", attributes: ["studentCode", "major"] },
        ],
        attributes: { exclude: ["passwordHash"] },
      });

      res.json({
        message: "Cập nhật thông tin thành công",
        user: {
          id: (updated as any).id,
          username: (updated as any).username,
          email: (updated as any).email,
          fullName: (updated as any).fullName,
          role: (updated as any).role?.name,
          studentCode: (updated as any).student?.studentCode ?? null,
          major: (updated as any).student?.major ?? null,
        },
      });
    } catch (error: any) {
      logger.error("Update profile error:", error);
      res.status(500).json({ message: "Lỗi khi cập nhật thông tin", error: error.message });
    }
  }
}
