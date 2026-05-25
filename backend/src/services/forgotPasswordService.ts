import nodemailer from "nodemailer";
import crypto from "crypto";
import dotenv from "dotenv";
import { ForgotPassword } from "../models/ForgotPassword";
import { User } from "../models/User";
import logger from "../utils/logger";
import { Op } from "sequelize";
import bcrypt from "bcryptjs";

dotenv.config();

class ForgotPasswordService {
  private transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT) || 587,
    secure: (process.env.SMTP_PORT || "587") === "465",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  /**
   * Tạo token reset password và gửi email
   */
  async sendResetPasswordEmail(email: string): Promise<void> {
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
      throw new Error("SMTP credentials are not configured");
    }

    // Tìm user theo email
    const user = await User.findOne({ where: { email } });
    if (!user) {
      // Throw error với message chung để không tiết lộ thông tin user
      logger.warn(`Password reset requested for non-existent email: ${email}`);
      throw new Error("Email không tồn tại trong hệ thống");
    }

    // Tạo token ngẫu nhiên
    const token = crypto.randomBytes(32).toString("hex");
    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

    // Thời gian hết hạn: 1 ngày (24h)
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 24);

    // Xóa các token cũ chưa sử dụng của user này
    await ForgotPassword.destroy({
      where: {
        userId: user.id,
        usedAt: null,
      },
    });

    // Tạo record mới
    await ForgotPassword.create({
      userId: user.id,
      email: user.email,
      token: hashedToken,
      expiresAt,
    });

    // Tạo link reset password
    const resetUrl = `${process.env.FRONTEND_URL || "http://localhost:5173"}/reset-password?token=${token}`;

    // Xử lý tên người gửi
    let from = process.env.SMTP_FROM || process.env.SMTP_USER;
    const smtpUser = process.env.SMTP_USER;
    if (from && smtpUser && !from.includes("<")) {
      from = `${from} <${smtpUser}>`;
    }

    // Gửi email
    await this.transporter.sendMail({
      from,
      to: email,
      subject: "🔑 Đặt lại mật khẩu - Hệ Thống Quản Lý Sinh Viên",
      html: this.getResetPasswordEmailTemplate(user.fullName, resetUrl),
    });

    logger.info(`Password reset email sent to ${email}`);
  }

  /**
   * Xác thực token reset password
   */
  async verifyResetToken(
    token: string,
  ): Promise<{ valid: boolean; email?: string }> {
    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

    const resetRecord = await ForgotPassword.findOne({
      where: {
        token: hashedToken,
        usedAt: null,
        expiresAt: {
          [Op.gt]: new Date(),
        },
      },
    });

    if (!resetRecord) {
      return { valid: false };
    }

    return { valid: true, email: resetRecord.email };
  }

  /**
   * Reset password với token
   */
  async resetPassword(token: string, newPassword: string): Promise<void> {
    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

    const resetRecord = await ForgotPassword.findOne({
      where: {
        token: hashedToken,
        usedAt: null,
        expiresAt: {
          [Op.gt]: new Date(),
        },
      },
    });

    if (!resetRecord) {
      throw new Error("Token không hợp lệ hoặc đã hết hạn");
    }

    // Cập nhật password của user
    const user = await User.findByPk(resetRecord.userId);
    if (!user) {
      throw new Error("Không tìm thấy người dùng");
    }

    // Hash password mới
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.passwordHash = hashedPassword;
    await user.save();

    // Đánh dấu token đã sử dụng
    resetRecord.usedAt = new Date();
    await resetRecord.save();

    logger.info(`Password reset successfully for user: ${user.email}`);
  }

  /**
   * Xóa các token đã hết hạn
   */
  async cleanupExpiredTokens(): Promise<void> {
    await ForgotPassword.destroy({
      where: {
        expiresAt: {
          [Op.lt]: new Date(),
        },
      },
    });
    logger.info("Cleaned up expired password reset tokens");
  }

  /**
   * Template email reset password
   */
  private getResetPasswordEmailTemplate(
    fullName: string,
    resetUrl: string,
  ): string {
    return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>🔑 Đặt lại mật khẩu - Hệ Thống Quản Lý Sinh Viên</title>
</head>
<body style="margin:0;padding:0;background:#f0eeff;font-family:'Segoe UI',Arial,sans-serif;">
  <div style="padding:40px 20px;">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 8px 32px rgba(80,60,160,0.12);">
      <div style="background:linear-gradient(135deg,#7c3aed 0%,#3b82f6 100%);padding:36px 32px;text-align:center;">
        <h1 style="margin:0;font-size:28px;font-weight:700;color:#ffffff;letter-spacing:-0.5px;">Đặt Lại Mật Khẩu</h1>
      </div>
      <div style="padding:36px 32px;">
        <p style="margin:0 0 8px;font-size:16px;color:#1e293b;font-weight:500;">
          Xin chào ${fullName},
        </p>
        <p style="margin:0 0 24px;font-size:15px;color:#64748b;line-height:1.6;">
          Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn. Nhấp vào nút bên dưới để đặt lại mật khẩu:
        </p>
        <div style="text-align:center;margin:32px 0;">
          <a href="${resetUrl}" style="display:inline-block;padding:14px 32px;background:linear-gradient(135deg,#7c3aed 0%,#3b82f6 100%);color:#ffffff;text-decoration:none;border-radius:10px;font-weight:600;font-size:15px;box-shadow:0 4px 16px rgba(124,58,237,0.3);">
            Đặt Lại Mật Khẩu
          </a>
        </div>
        <div style="margin:24px 0;padding:16px;background:#fef3c7;border-radius:8px;border-left:4px solid #f59e0b;">
          <p style="margin:0;font-size:14px;color:#92400e;line-height:1.5;">
            <strong>⚠️ Lưu ý:</strong> Link này chỉ có hiệu lực trong <strong>24 giờ</strong>.
          </p>
        </div>
        <p style="margin:24px 0 0;font-size:14px;color:#64748b;line-height:1.6;">
          Nếu bạn không yêu cầu đặt lại mật khẩu, vui lòng bỏ qua email này. Mật khẩu của bạn sẽ không thay đổi.
        </p>
        <div style="margin-top:32px;padding-top:24px;border-top:1px solid #e2e8f0;">
          <p style="margin:0;font-size:13px;color:#94a3b8;text-align:center;">
            Đây là email tự động, vui lòng không trả lời email này.
          </p>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;
  }
}

export const forgotPasswordService = new ForgotPasswordService();
