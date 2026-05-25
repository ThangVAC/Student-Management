import { Response } from "express";
import { Class } from "../models/Class";
import { ClassStudent } from "../models/ClassStudent";
import { Student } from "../models/Student";
import { Teacher } from "../models/Teacher";
import { User } from "../models/User";
import { AuthRequest } from "../middleware/auth";
import logger from "../utils/logger";

export class EnrollmentController {
  /**
   * Lấy danh sách lớp học có sẵn với trạng thái đăng ký (cho sinh viên)
   */
  async getAvailableClasses(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;

      // Get student record
      const student = await Student.findOne({ where: { userId } });
      if (!student) {
        return res
          .status(404)
          .json({ message: "Không tìm thấy thông tin sinh viên" });
      }

      // Get all active classes
      const classes = await Class.findAll({
        where: { isActive: true },
        include: [
          {
            model: Teacher,
            as: "teacher",
            include: [
              {
                model: User,
                as: "user",
                attributes: ["id", "fullName", "email"],
              },
            ],
          },
        ],
        order: [["created_at", "DESC"]],
      });

      // Get student's enrollments
      const enrollments = await ClassStudent.findAll({
        where: { studentId: student.id },
      });

      const enrollmentMap = new Map();
      enrollments.forEach((e) => {
        enrollmentMap.set(e.classId, e.status);
      });

      // Format response with enrollment status
      const classesWithStatus = await Promise.all(
        classes.map(async (classItem) => {
          const currentStudents = await ClassStudent.count({
            where: { classId: classItem.id, status: "active" },
          });

          const enrollmentStatus = enrollmentMap.get(classItem.id);

          return {
            id: classItem.id,
            className: classItem.className,
            classCode: classItem.classCode,
            semester: classItem.semester,
            schedule: classItem.schedule || "Chưa cập nhật",
            room: classItem.room || "Chưa cập nhật",
            maxStudents: classItem.maxStudents,
            currentStudents,
            teacherName: classItem.teacher?.user?.fullName || "Chưa phân công",
            isRegistered:
              enrollmentStatus === "active" || enrollmentStatus === "completed",
            isPending: enrollmentStatus === "pending",
          };
        }),
      );

      res.json({ classes: classesWithStatus });
    } catch (error: any) {
      logger.error("Get available classes error:", error);
      res
        .status(500)
        .json({
          message: "Lỗi khi lấy danh sách lớp học",
          error: error.message,
        });
    }
  }

  /**
   * Sinh viên đăng ký vào lớp
   */
  async registerClass(req: AuthRequest, res: Response) {
    try {
      const { classId } = req.body;
      const userId = req.user?.id;

      // Get student record
      const student = await Student.findOne({ where: { userId } });
      if (!student) {
        return res
          .status(404)
          .json({ message: "Không tìm thấy thông tin sinh viên" });
      }

      // Check if class exists
      const classRecord = await Class.findByPk(classId as string);
      if (!classRecord) {
        return res.status(404).json({ message: "Lớp học không tồn tại" });
      }

      // Check if already enrolled
      const existing = await ClassStudent.findOne({
        where: { classId, studentId: student.id },
      });

      if (existing) {
        return res.status(400).json({
          message: "Bạn đã tham gia lớp học này",
        });
      }

      // Check class capacity
      const currentCount = await ClassStudent.count({
        where: { classId, status: "active" },
      });

      if (currentCount >= classRecord.maxStudents) {
        return res.status(400).json({ message: "Lớp học đã đầy" });
      }

      // Create enrollment
      await ClassStudent.create({
        classId,
        studentId: student.id,
        status: "active",
        enrolledAt: new Date(),
      });

      logger.info(
        `Student ${student.studentCode} registered for class ${classRecord.classCode}`,
      );

      res.status(201).json({
        message: "Đăng ký lớp học thành công.",
      });
    } catch (error: any) {
      logger.error("Register class error:", error);
      res
        .status(500)
        .json({ message: "Lỗi khi đăng ký lớp học", error: error.message });
    }
  }

  /**
   * Lấy danh sách đăng ký chờ duyệt (teacher/admin)
   */
  async getPendingEnrollments(req: AuthRequest, res: Response) {
    try {
      const { classId } = req.params;

      const enrollments = await ClassStudent.findAll({
        where: { classId, status: "pending" },
        include: [
          {
            model: Student,
            as: "student",
            include: [
              {
                model: User,
                as: "user",
                attributes: { exclude: ["passwordHash"] },
              },
            ],
          },
        ],
        order: [["enrolledAt", "DESC"]],
      });

      res.json({ enrollments });
    } catch (error: any) {
      logger.error("Get pending enrollments error:", error);
      res
        .status(500)
        .json({
          message: "Lỗi khi lấy danh sách đăng ký",
          error: error.message,
        });
    }
  }

  /**
   * Duyệt đăng ký (teacher/admin)
   */
  async approveEnrollment(req: AuthRequest, res: Response) {
    try {
      const { enrollmentId } = req.params;
      const { status } = req.body; // 'active' or 'rejected'

      const enrollment = await ClassStudent.findByPk(enrollmentId as string, {
        include: [
          { model: Student, as: "student" },
          { model: Class, as: "class" },
        ],
      });

      if (!enrollment) {
        return res.status(404).json({ message: "Không tìm thấy đăng ký" });
      }

      if (enrollment.status !== "pending") {
        return res.status(400).json({ message: "Đăng ký đã được xử lý" });
      }

      // Check if teacher has permission
      const userRole = await req.user?.getRole();
      const classRecord = await Class.findByPk(enrollment.classId);

      if (userRole?.name === "teacher") {
        const teacher = await req.user?.getTeacher();
        if (teacher && teacher.id !== classRecord?.teacherId) {
          return res
            .status(403)
            .json({ message: "Bạn không có quyền duyệt lớp này" });
        }
      }

      await enrollment.update({ status });

      logger.info(
        `Enrollment ${enrollmentId} ${status} by user ${req.user?.email}`,
      );

      res.json({
        message:
          status === "active" ? "Duyệt đăng ký thành công" : "Từ chối đăng ký",
        enrollment,
      });
    } catch (error: any) {
      logger.error("Approve enrollment error:", error);
      res
        .status(500)
        .json({ message: "Lỗi khi duyệt đăng ký", error: error.message });
    }
  }

  /**
   * Lấy lớp học của sinh viên
   */
  async getMyClasses(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;

      const student = await Student.findOne({ where: { userId } });
      if (!student) {
        return res
          .status(404)
          .json({ message: "Không tìm thấy thông tin sinh viên" });
      }

      const enrollments = await ClassStudent.findAll({
        where: { studentId: student.id },
        include: [
          {
            model: Class,
            as: "class",
            include: [
              {
                association: "teacher",
                include: [
                  {
                    association: "user",
                    attributes: { exclude: ["passwordHash"] },
                  },
                ],
              },
            ],
          },
        ],
        order: [["enrolledAt", "DESC"]],
      });

      res.json({ classes: enrollments });
    } catch (error: any) {
      logger.error("Get my classes error:", error);
      res
        .status(500)
        .json({
          message: "Lỗi khi lấy danh sách lớp học",
          error: error.message,
        });
    }
  }
}
