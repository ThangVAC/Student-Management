import { Response } from "express";
import { Teacher } from "../models/Teacher";
import { User } from "../models/User";
import { AuthRequest } from "../middleware/auth";
import { userService } from "../services/userService";
import logger from "../utils/logger";

export class TeacherController {
  async getAll(req: AuthRequest, res: Response) {
    try {
      const teachers = await Teacher.findAll({
        include: [
          {
            model: User,
            as: "user",
            attributes: { exclude: ["passwordHash"] },
          },
        ],
        order: [["created_at", "DESC"]],
      });
      res.json({ teachers });
    } catch (error: any) {
      logger.error("Get teachers error:", error);
      res.status(500).json({ message: "Lỗi khi lấy danh sách giảng viên", error: error.message });
    }
  }

  async getById(req: AuthRequest, res: Response) {
    try {
      const teacher = await Teacher.findByPk(req.params.id as string, {
        include: [
          {
            model: User,
            as: "user",
            attributes: { exclude: ["passwordHash"] },
          },
        ],
      });

      if (!teacher) {
        return res.status(404).json({ message: "Giảng viên không tồn tại" });
      }

      res.json({ teacher });
    } catch (error: any) {
      logger.error("Get teacher error:", error);
      res.status(500).json({ message: "Lỗi khi lấy thông tin giảng viên", error: error.message });
    }
  }

  async create(req: AuthRequest, res: Response) {
    try {
      const { username, email, password, fullName, phone, department, specialization, bio } = req.body;

      if (!username || !email || !password || !fullName) {
        return res.status(400).json({ message: "Thiếu thông tin bắt buộc: username, email, password, fullName" });
      }

      // Create user via userService (handles validation, hashing, teacherCode generation)
      const user = await userService.createUser({
        username, email, password, fullName,
        phone: phone || undefined,
        roleName: "teacher",
        department: department || undefined,
        specialization: specialization || undefined,
        bio: bio || undefined,
      });

      // Auto-activate (admin-created accounts don't need email verification)
      await User.update({ isActive: true }, { where: { id: user.id } });

      const teacher = await Teacher.findOne({
        where: { userId: user.id },
        include: [{ model: User, as: "user", attributes: { exclude: ["passwordHash"] } }],
      });

      logger.info(`Teacher created: ${email}`);
      res.status(201).json({ message: "Tạo giảng viên thành công", teacher });
    } catch (error: any) {
      logger.error("Create teacher error:", error);
      res.status(400).json({ message: error.message || "Lỗi khi tạo giảng viên" });
    }
  }

  async update(req: AuthRequest, res: Response) {
    try {
      const teacher = await Teacher.findByPk(req.params.id as string, {
        include: [{ model: User, as: "user" }],
      });
      if (!teacher) {
        return res.status(404).json({ message: "Giảng viên không tồn tại" });
      }

      const { fullName, phone, department, specialization, bio, isActive, newPassword } = req.body;

      // Update User record
      const userUpdates: any = {};
      if (fullName !== undefined) userUpdates.fullName = fullName;
      if (phone !== undefined) userUpdates.phone = phone;
      if (isActive !== undefined) userUpdates.isActive = isActive;
      if (newPassword) {
        const bcrypt = require("bcrypt");
        userUpdates.passwordHash = await bcrypt.hash(newPassword, 10);
      }
      if (Object.keys(userUpdates).length > 0) {
        await User.update(userUpdates, { where: { id: teacher.userId } });
      }

      // Update Teacher record
      const teacherUpdates: any = {};
      if (department !== undefined) teacherUpdates.department = department;
      if (specialization !== undefined) teacherUpdates.specialization = specialization;
      if (bio !== undefined) teacherUpdates.bio = bio;
      if (Object.keys(teacherUpdates).length > 0) {
        await teacher.update(teacherUpdates);
      }

      const updated = await Teacher.findByPk(teacher.id, {
        include: [{ model: User, as: "user", attributes: { exclude: ["passwordHash"] } }],
      });

      logger.info(`Teacher updated: ${teacher.teacherCode}`);
      res.json({ message: "Cập nhật giảng viên thành công", teacher: updated });
    } catch (error: any) {
      logger.error("Update teacher error:", error);
      res.status(400).json({ message: error.message || "Lỗi khi cập nhật giảng viên" });
    }
  }

  async delete(req: AuthRequest, res: Response) {
    try {
      const teacher = await Teacher.findByPk(req.params.id as string);
      if (!teacher) {
        return res.status(404).json({ message: "Giảng viên không tồn tại" });
      }

      const teacherCode = teacher.teacherCode;
      // Delete the User record — cascades to Teacher via FK
      await User.destroy({ where: { id: teacher.userId } });

      logger.info(`Teacher deleted: ${teacherCode}`);
      res.json({ message: "Xoá giảng viên thành công" });
    } catch (error: any) {
      logger.error("Delete teacher error:", error);
      res.status(500).json({ message: error.message || "Lỗi khi xoá giảng viên" });
    }
  }
}
