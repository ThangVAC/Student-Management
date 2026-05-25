import { Response } from "express";
import { Class } from "../models/Class";
import { Teacher } from "../models/Teacher";
import { Student } from "../models/Student";
import { ClassStudent } from "../models/ClassStudent";
import { AuthRequest } from "../middleware/auth";
import logger from "../utils/logger";
import { sequelize } from "../config/database";

export class ClassController {
  /**
   * Lấy danh sách lớp học
   */
  async getAll(req: AuthRequest, res: Response) {
    try {
      const { page = 1, limit = 10, teacherId, semester } = req.query;
      const offset = (Number(page) - 1) * Number(limit);

      const where: any = { isActive: true };
      if (teacherId) where.teacherId = teacherId;
      if (semester) where.semester = semester;

      const { count, rows } = await Class.findAndCountAll({
        where,
        limit: Number(limit),
        offset,
        attributes: {
          include: [
            [
              sequelize.literal(
                `(SELECT COUNT(*) FROM class_students WHERE class_students.class_id = \`Class\`.\`id\`)`
              ),
              "studentCount",
            ],
          ],
        },
        include: [
          {
            model: Teacher,
            as: "teacher",
            include: [
              {
                model: require("../models/User").User,
                as: "user",
                attributes: ["id", "fullName", "email"],
              },
            ],
          },
        ],
        order: [["created_at", "DESC"]],
      });

      res.json({
        classes: rows,
        pagination: {
          total: count,
          page: Number(page),
          limit: Number(limit),
          totalPages: Math.ceil(count / Number(limit)),
        },
      });
    } catch (error: any) {
      logger.error("Get classes error:", error);
      res
        .status(500)
        .json({ message: "Lỗi khi lấy danh sách lớp", error: error.message });
    }
  }

  /**
   * Lấy chi tiết lớp học theo classCode
   */
  async getByClassCode(req: AuthRequest, res: Response) {
    try {
      const { classCode } = req.params;

      const classData = await Class.findOne({
        where: { classCode, isActive: true },
        include: [
          {
            model: Teacher,
            as: "teacher",
            include: [
              {
                model: require("../models/User").User,
                as: "user",
                attributes: ["id", "fullName", "email"],
              },
            ],
          },
          {
            model: Student,
            as: "students",
            through: { attributes: [["enrolled_at", "enrolledAt"], "status"] },
            include: [
              {
                model: require("../models/User").User,
                as: "user",
                attributes: ["id", "fullName", "email"],
              },
            ],
          },
        ],
      });

      if (!classData) {
        return res.status(404).json({ message: "Lớp học không tồn tại" });
      }

      res.json(classData);
    } catch (error: any) {
      logger.error("Get class by code error:", error);
      res
        .status(500)
        .json({ message: "Lỗi khi lấy thông tin lớp", error: error.message });
    }
  }

  /**
   * Lấy chi tiết lớp học theo className
   */
  async getByClassName(req: AuthRequest, res: Response) {
    try {
      const { className } = req.params;

      const classData = await Class.findOne({
        where: { className, isActive: true },
        include: [
          {
            model: Teacher,
            as: "teacher",
            include: [
              {
                model: require("../models/User").User,
                as: "user",
                attributes: ["id", "fullName", "email"],
              },
            ],
          },
          {
            model: Student,
            as: "students",
            through: { attributes: [["enrolled_at", "enrolledAt"], "status"] },
            include: [
              {
                model: require("../models/User").User,
                as: "user",
                attributes: ["id", "fullName", "email"],
              },
            ],
          },
        ],
      });

      if (!classData) {
        return res.status(404).json({ message: "Lớp học không tồn tại" });
      }

      res.json(classData);
    } catch (error: any) {
      logger.error("Get class by name error:", error);
      res
        .status(500)
        .json({ message: "Lỗi khi lấy thông tin lớp", error: error.message });
    }
  }

  /**
   * Lấy chi tiết lớp học
   */
  async getById(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;

      const classData = await Class.findByPk(id as string, {
        include: [
          {
            model: Teacher,
            as: "teacher",
            include: [
              {
                model: require("../models/User").User,
                as: "user",
                attributes: ["id", "fullName", "email"],
              },
            ],
          },
          {
            model: Student,
            as: "students",
            through: { attributes: [["enrolled_at", "enrolledAt"], "status"] },
            include: [
              {
                model: require("../models/User").User,
                as: "user",
                attributes: ["id", "fullName", "email"],
              },
            ],
          },
        ],
      });

      if (!classData) {
        return res.status(404).json({ message: "Lớp học không tồn tại" });
      }

      res.json(classData);
    } catch (error: any) {
      logger.error("Get class error:", error);
      res
        .status(500)
        .json({ message: "Lỗi khi lấy thông tin lớp", error: error.message });
    }
  }

  /**
   * Tạo lớp học mới
   */
  async create(req: AuthRequest, res: Response) {
    try {
      const classData = await Class.create(req.body);

      logger.info(`Class created: ${classData.classCode}`);
      res.status(201).json({
        message: "Tạo lớp học thành công",
        class: classData,
      });
    } catch (error: any) {
      logger.error("Create class error:", error);
      res
        .status(500)
        .json({ message: "Lỗi khi tạo lớp", error: error.message });
    }
  }

  /**
   * Cập nhật lớp học
   */
  async update(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      const classData = await Class.findByPk(id as string);

      if (!classData) {
        return res.status(404).json({ message: "Lớp học không tồn tại" });
      }

      await classData.update(req.body);

      logger.info(`Class updated: ${classData.classCode}`);
      res.json({
        message: "Cập nhật lớp học thành công",
        class: classData,
      });
    } catch (error: any) {
      logger.error("Update class error:", error);
      res
        .status(500)
        .json({ message: "Lỗi khi cập nhật lớp", error: error.message });
    }
  }

  /**
   * Xoá lớp học
   */
  async delete(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      const classData = await Class.findByPk(id as string);

      if (!classData) {
        return res.status(404).json({ message: "Lớp học không tồn tại" });
      }

      // Soft delete
      await classData.update({ isActive: false });

      logger.info(`Class deleted: ${classData.classCode}`);
      res.json({ message: "Xoá lớp học thành công" });
    } catch (error: any) {
      logger.error("Delete class error:", error);
      res
        .status(500)
        .json({ message: "Lỗi khi xoá lớp", error: error.message });
    }
  }

  /**
   * Thêm sinh viên vào lớp
   */
  async addStudent(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      const { studentId } = req.body;

      const classData = await Class.findByPk(id as string);
      if (!classData) {
        return res.status(404).json({ message: "Lớp học không tồn tại" });
      }

      const student = await Student.findByPk(studentId);
      if (!student) {
        return res.status(404).json({ message: "Sinh viên không tồn tại" });
      }

      // Check if student already in class
      const existing = await ClassStudent.findOne({
        where: { classId: id, studentId },
      });

      if (existing) {
        return res.status(400).json({ message: "Sinh viên đã có trong lớp" });
      }

      await ClassStudent.create({
        classId: id,
        studentId,
        status: "active",
      });

      logger.info(`Student ${studentId} added to class ${id}`);
      res.status(201).json({ message: "Thêm sinh viên vào lớp thành công" });
    } catch (error: any) {
      logger.error("Add student to class error:", error);
      res
        .status(500)
        .json({ message: "Lỗi khi thêm sinh viên", error: error.message });
    }
  }

  /**
   * Xoá sinh viên khỏi lớp
   */
  async removeStudent(req: AuthRequest, res: Response) {
    try {
      const { classId, studentId } = req.params;

      const classStudent = await ClassStudent.findOne({
        where: { classId, studentId },
      });

      if (!classStudent) {
        return res
          .status(404)
          .json({ message: "Sinh viên không có trong lớp" });
      }

      await classStudent.destroy();

      logger.info(`Student ${studentId} removed from class ${classId}`);
      res.json({ message: "Xoá sinh viên khỏi lớp thành công" });
    } catch (error: any) {
      logger.error("Remove student from class error:", error);
      res
        .status(500)
        .json({ message: "Lỗi khi xoá sinh viên", error: error.message });
    }
  }
}
