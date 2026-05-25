import { Response } from "express";
import { User } from "../models/User";
import { AuthRequest } from "../middleware/auth";
import logger from "../utils/logger";
import { userService } from "../services/userService";

export class UserController {
  /**
   * Lấy tất cả users (chỉ admin)
   */
  async getAll(req: AuthRequest, res: Response) {
    try {
      const { page = 1, limit = 20, role, search } = req.query;

      const result = await userService.getUsers({
        page: Number(page),
        limit: Number(limit),
        roleName: role as string,
        search: search as string,
      });

      res.json(result);
    } catch (error: any) {
      logger.error("Get users error:", error);
      res.status(500).json({
        message: "Lỗi khi lấy danh sách người dùng",
        error: error.message,
      });
    }
  }

  /**
   * Tạo user mới (admin only) - Sử dụng UserService
   */
  async create(req: AuthRequest, res: Response) {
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

      // Validate required fields
      if (!username || !email || !password || !fullName || !roleName) {
        return res.status(400).json({
          message: "Thiếu thông tin bắt buộc",
        });
      }

      // Sử dụng UserService để tạo user
      const user = await userService.createUser({
        username,
        email,
        password,
        fullName,
        phone,
        roleName,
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

      res.status(201).json({
        message: "Tạo người dùng thành công",
        user,
      });
    } catch (error: any) {
      logger.error("Create user error:", error);

      // Handle specific errors
      if (
        error.message.includes("đã tồn tại") ||
        error.message.includes("đã được sử dụng")
      ) {
        return res.status(400).json({ message: error.message });
      }

      res
        .status(500)
        .json({ message: "Lỗi khi tạo người dùng", error: error.message });
    }
  }

  /**
   * Cập nhật user - Sử dụng UserService
   */
  async update(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      const {
        fullName,
        phone,
        isActive,
        password,
        // Student fields
        dateOfBirth,
        gender,
        address,
        major,
        // Teacher fields
        department,
        specialization,
        bio,
      } = req.body;

      const user = await User.findByPk(id as string);
      if (!user) {
        return res.status(404).json({ message: "Người dùng không tồn tại" });
      }

      // Cập nhật user info và student/teacher info
      const updatedUser = await userService.updateUser(parseInt(id as string), {
        fullName,
        phone,
        password,
        // Student fields
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined,
        gender,
        address,
        major,
        // Teacher fields
        department,
        specialization,
        bio,
      });

      // Cập nhật isActive riêng (không qua service)
      if (isActive !== undefined) {
        await user.update({ isActive });
      }

      res.json({
        message: "Cập nhật người dùng thành công",
        user: updatedUser,
      });
    } catch (error: any) {
      logger.error("Update user error:", error);
      res
        .status(500)
        .json({ message: "Lỗi khi cập nhật người dùng", error: error.message });
    }
  }

  /**
   * Xóa user (soft delete)
   */
  async delete(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;

      // Prevent deleting admin
      const user = await User.findByPk(id as string, { include: ["role"] });
      if (!user) {
        return res.status(404).json({ message: "Người dùng không tồn tại" });
      }

      const role = await user.getRole();
      if (role.name === "admin") {
        return res
          .status(403)
          .json({ message: "Không thể xóa tài khoản admin" });
      }

      await user.update({ isActive: false });
      logger.info(`User deactivated: ${user.email}`);

      res.json({ message: "Vô hiệu hóa người dùng thành công" });
    } catch (error: any) {
      logger.error("Delete user error:", error);
      res
        .status(500)
        .json({ message: "Lỗi khi xóa người dùng", error: error.message });
    }
  }
}
