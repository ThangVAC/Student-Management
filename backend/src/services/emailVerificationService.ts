import nodemailer from "nodemailer";
import EmailTemplates from "email-templates";
import path from "path";
import logger from "../utils/logger";
import dotenv from "dotenv";
import crypto from "crypto";
import { EmailVerification } from "../models/EmailVerification";
import { User } from "../models/User";
import { Role } from "../models/Role";

interface VerificationEntry {
  code: string;
  expiresAt: number;
  verified: boolean;
  attempts: number;
}

dotenv.config();

class EmailVerificationService {
  private transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT) || 587,
    secure: (process.env.SMTP_PORT || "587") === "465",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  private emailTemplates = new EmailTemplates({
    message: {
      from: this.getFormattedFrom(),
    },
    transport: this.transporter,
    send: true,
    preview: false,
    views: {
      root: path.join(__dirname, "../../templates"),
      options: {
        extension: "pug",
      },
    },
  });

  private getFormattedFrom(): string {
    const smtpUser = process.env.SMTP_USER;
    const smtpFrom = process.env.SMTP_FROM || "Quản Lý Sinh Viên";
    if (smtpUser && !smtpFrom.includes("<")) {
      return `${smtpFrom} <${smtpUser}>`;
    }
    return smtpFrom;
  }

  private codes = new Map<string, VerificationEntry>();

  private generateCode() {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  async sendCode(email: string) {
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
      throw new Error("SMTP credentials are not configured");
    }

    // Nếu đã có mã và chưa hết hạn thì gửi lại mã cũ, không tạo mã mới
    const entry = this.codes.get(email);
    let code: string;
    let expiresAt: number;
    if (entry && Date.now() < entry.expiresAt) {
      code = entry.code;
      expiresAt = entry.expiresAt;
    } else {
      code = this.generateCode();
      expiresAt = Date.now() + 10 * 60 * 1000; // 10 phút
      this.codes.set(email, {
        code,
        expiresAt,
        verified: false,
        attempts: 0,
      });
    }

    // Xử lý tên người gửi: nếu SMTP_FROM không chứa <...>, format lại cho đúng chuẩn
    let from = process.env.SMTP_FROM || process.env.SMTP_USER;
    const smtpUser = process.env.SMTP_USER;
    if (from && smtpUser && !from.includes("<")) {
      from = `${from} <${smtpUser}>`;
    }

    await this.transporter.sendMail({
      from,
      to: email,
      subject: "Mã xác thực email (OTP)",
      text: `Mã xác thực của bạn là ${code}. Mã có hiệu lực trong 10 phút.`,
      html: `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Mã xác thực OTP</title>
</head>
<body style="margin:0;padding:0;background:#f0eeff;font-family:'Segoe UI',Arial,sans-serif;">
  <div style="padding:40px 20px;">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 8px 32px rgba(80,60,160,0.12);">
      <div style="background:linear-gradient(135deg,#7c3aed 0%,#3b82f6 100%);padding:36px 32px;text-align:center;">
        <div style="width:64px;height:64px;background:rgba(255,255,255,0.2);border-radius:50%;margin:0 auto 16px;display:flex;align-items:center;justify-content:center;">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
        </div>
        <h1 style="font-size:22px;font-weight:700;color:#ffffff;margin:0;letter-spacing:-0.3px;">Mã xác thực OTP</h1>
      </div>
      <div style="padding:36px 32px;">
        <p style="font-size:15px;color:#555;line-height:1.7;margin-bottom:24px;">Mã xác thực email của bạn là:</p>
        <div style="background:#f5f4fb;border:2px dashed #7c3aed;border-radius:12px;padding:24px;text-align:center;margin-bottom:24px;">
          <span style="font-size:36px;font-weight:700;letter-spacing:10px;color:#7c3aed;font-family:'Courier New',monospace;">${code}</span>
        </div>
        <div style="background:#fff8e8;border-left:3px solid #f59e0b;border-radius:8px;padding:14px 16px;font-size:13px;color:#92400e;line-height:1.6;">
          <strong style="display:block;margin-bottom:6px;color:#b45309;">Lưu ý:</strong>
          Mã có hiệu lực trong <strong>10 phút</strong>. Không chia sẻ mã này với bất kỳ ai.
        </div>
      </div>
      <div style="background:#f8f7ff;border-top:1px solid #e8e5f5;padding:20px 32px;text-align:center;">
        <p style="font-weight:700;color:#7c3aed;font-size:14px;margin:0 0 6px;">Hệ Thống Quản Lý Sinh Viên</p>
        <p style="font-size:12px;color:#9b97be;margin:0;">Email được gửi tự động &bull; Vui lòng không trả lời</p>
      </div>
    </div>
  </div>
</body>
</html>`,
    });

    logger.info("OTP sent to email", { email });
  }

  verifyCode(email: string, code: string, consume = false) {
    const entry = this.codes.get(email);

    if (!entry) {
      return false;
    }

    if (Date.now() > entry.expiresAt) {
      this.codes.delete(email);
      return false;
    }

    if (entry.code !== code) {
      entry.attempts += 1;
      return false;
    }

    entry.verified = true;

    if (consume) {
      this.codes.delete(email);
    }

    return true;
  }

  /**
   * Gửi email chào mừng sau khi xác thực thành công
   */
  async sendWelcomeEmail(
    userId: number,
    email: string,
    fullName: string,
    username: string,
    roleName: string,
  ) {
    // Tạo login URL
    const loginUrl = `${process.env.FRONTEND_URL || "http://localhost:3000"}/login`;

    // Gửi email sử dụng template
    await this.emailTemplates.send({
      template: "welcome-email",
      message: {
        to: email,
        subject:
          "🎉 Chào mừng đến với Hệ Thống Quản Lý Sinh Viên - Tài khoản đã được kích hoạt!",
      } as any,
      locals: {
        fullName,
        username,
        email,
        roleName,
        loginUrl,
      },
    });

    logger.info("Welcome email sent", { userId, email });
  }

  /**
   * Tạo token xác thực email và gửi email
   */
  async sendVerificationEmail(userId: number, email: string, fullName: string) {
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
      throw new Error("SMTP credentials are not configured");
    }

    // Tạo token duy nhất
    const token = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 giờ

    // Lưu vào database
    await EmailVerification.create({
      userId,
      email,
      token,
      expiresAt,
    });

    // Tạo verification URL
    const verificationUrl = `${process.env.FRONTEND_URL || "http://localhost:3000"}/verify-email?token=${token}`;

    // Gửi email sử dụng template
    await this.emailTemplates.send({
      template: "verification-email",
      message: {
        to: email,
        subject: "✉️ Xác thực Email tài khoản - Hệ Thống Quản Lý Sinh Viên",
      } as any,
      locals: {
        fullName,
        verificationUrl,
      },
    });

    logger.info("Verification email sent", { userId, email });
  }

  /**
   * Gửi lại email xác thực với token mới (xóa token cũ)
   */
  async resendVerificationEmail(
    userId: number,
    email: string,
    fullName: string,
  ) {
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
      throw new Error("SMTP credentials are not configured");
    }

    // Xóa tất cả token cũ chưa verify của user này
    await EmailVerification.destroy({
      where: {
        userId,
        verifiedAt: null,
      },
    });

    logger.info("Old verification tokens deleted", { userId, email });

    // Tạo token mới
    const token = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 giờ

    // Lưu vào database
    await EmailVerification.create({
      userId,
      email,
      token,
      expiresAt,
    });

    // Tạo verification URL
    const verificationUrl = `${process.env.FRONTEND_URL || "http://localhost:3000"}/verify-email?token=${token}`;

    // Gửi email sử dụng template resend
    await this.emailTemplates.send({
      template: "resend-verification-email",
      message: {
        to: email,
        subject: "🔄 Gửi lại mã xác thực - Hệ Thống Quản Lý Sinh Viên",
      } as any,
      locals: {
        fullName,
        verificationUrl,
      },
    });

    logger.info("Resend verification email sent with new token", {
      userId,
      email,
    });
  }

  /**
   * Xác thực token email
   */
  async verifyEmailToken(token: string): Promise<boolean> {
    try {
      const verification = await EmailVerification.findOne({
        where: {
          token,
          verifiedAt: null,
        },
        include: [
          {
            model: User,
            as: "user",
            include: [{ model: Role, as: "role" }],
          },
        ],
      });

      if (!verification) {
        logger.warn("Verification token not found or already verified", {
          token,
        });
        return false;
      }

      // Kiểm tra hết hạn
      if (new Date() > verification.expiresAt) {
        logger.warn("Verification token expired", {
          token,
          expiresAt: verification.expiresAt,
        });
        return false;
      }

      // Cập nhật trạng thái
      await verification.update({ verifiedAt: new Date() });

      // Kích hoạt tài khoản user
      const user = (verification as any).user;
      if (user) {
        await user.update({ isActive: true });

        // Xóa tất cả email verification records của user sau khi xác thực thành công
        try {
          await EmailVerification.destroy({
            where: {
              userId: user.id,
            },
          });
          logger.info("Email verification records cleaned up", {
            userId: user.id,
          });
        } catch (cleanupError) {
          logger.error("Failed to cleanup verification records:", cleanupError);
          // Không throw error vì verification đã thành công
        }

        logger.info("Email verified and account activated", {
          userId: user.id,
          email: user.email,
        });
      }

      return true;
    } catch (error) {
      logger.error("Error verifying email token", { token, error });
      return false;
    }
  }
}

export const emailVerificationService = new EmailVerificationService();
