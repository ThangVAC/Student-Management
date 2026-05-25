import { Response } from "express";
import { AttendanceSession } from "../models/AttendanceSession";
import { AttendanceRecord } from "../models/AttendanceRecord";
import { Class } from "../models/Class";
import { Student } from "../models/Student";
import { ClassStudent } from "../models/ClassStudent";
import { FaceImage } from "../models/FaceImage";
import { AuthRequest } from "../middleware/auth";
import { User } from "../models/User";
import axios from "axios";
import logger from "../utils/logger";
import FormData from "form-data";
import { Op } from "sequelize";
import { emitAttendanceRecognized, emitAttendanceCheckout } from "../socket";
import * as XLSX from "xlsx";

export class AttendanceController {
  /**
   * Tạo buổi điểm danh mới
   */
  async createSession(req: AuthRequest, res: Response) {
    try {
      const { classId, sessionDate, sessionTime, sessionName, notes } =
        req.body;

      const classData = await Class.findByPk(classId);
      if (!classData) {
        return res.status(404).json({ message: "Lớp học không tồn tại" });
      }

      // Count students in class
      const studentCount = await classData.countStudents();

      const session = await AttendanceSession.create({
        classId,
        sessionDate,
        sessionTime,
        sessionName,
        teacherId: req.user.teacher?.id || classData.teacherId,
        totalStudents: studentCount,
        notes,
        status: "pending",
      });

      logger.info(`Attendance session created: ${session.id}`);
      res.status(201).json({
        message: "Tạo buổi điểm danh thành công",
        session,
      });
    } catch (error: any) {
      logger.error("Create session error:", error);
      res
        .status(500)
        .json({ message: "Lỗi khi tạo buổi điểm danh", error: error.message });
    }
  }

  /**
   * Lấy chi tiết buổi điểm danh
   */
  async getSession(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;

      const session = await AttendanceSession.findByPk(id as string, {
        include: [
          { model: Class, as: "class" },
          {
            model: AttendanceRecord,
            as: "records",
            include: [
              {
                model: Student,
                as: "student",
                include: [{ model: User, as: "user", attributes: ["id", "fullName", "username", "email"] }],
              },
            ],
          },
        ],
      });

      if (!session) {
        return res
          .status(404)
          .json({ message: "Buổi điểm danh không tồn tại" });
      }

      // Fill absent records cho sinh viên enrolled nhưng chưa có record
      const existingRecords = session.records || [];
      const recordedStudentIds = new Set(existingRecords.map((r: any) => r.studentId));

      const enrolledStudents = await ClassStudent.findAll({
        where: { classId: session.classId },
        include: [
          {
            model: Student,
            as: "student",
            include: [{ model: User, as: "user", attributes: ["id", "fullName", "username", "email"] }],
          },
        ],
      });

      const absentVirtualRecords = enrolledStudents
        .filter((cs) => !recordedStudentIds.has(cs.studentId))
        .map((cs) => ({
          id: -cs.studentId, // virtual ID
          sessionId: session.id,
          studentId: cs.studentId,
          status: "absent",
          checkInTime: null,
          confidenceScore: null,
          student: (cs as any).student,
        }));

      const allRecords = [...existingRecords, ...absentVirtualRecords];

      const sessionData = session.toJSON();
      sessionData.records = allRecords;
      sessionData.totalStudents = enrolledStudents.length;

      res.json({ session: sessionData });
    } catch (error: any) {
      logger.error("Get session error:", error);
      res.status(500).json({
        message: "Lỗi khi lấy thông tin buổi điểm danh",
        error: error.message,
      });
    }
  }

  /**
   * Lấy danh sách buổi điểm danh của lớp
   */
  async getClassSessions(req: AuthRequest, res: Response) {
    try {
      const { classId } = req.params;

      const sessions = await AttendanceSession.findAll({
        where: { classId },
        order: [
          ["sessionDate", "DESC"],
          ["sessionTime", "DESC"],
        ],
      });

      res.json({ sessions });
    } catch (error: any) {
      logger.error("Get class sessions error:", error);
      res.status(500).json({
        message: "Lỗi khi lấy danh sách buổi điểm danh",
        error: error.message,
      });
    }
  }

  /**
   * Điểm danh bằng ảnh (AI)
   */
  async recognizeFaces(req: AuthRequest, res: Response) {
    try {
      const { sessionId } = req.body;
      const photo = req.file;

      const parseExcludeStudentIds = (input: unknown): number[] => {
        if (!input) return [];

        if (Array.isArray(input)) {
          return input
            .map((id) => Number(id))
            .filter((id) => Number.isInteger(id) && id > 0);
        }

        if (typeof input === "string") {
          const trimmed = input.trim();
          if (!trimmed) return [];

          try {
            const parsed = JSON.parse(trimmed);
            if (Array.isArray(parsed)) {
              return parsed
                .map((id) => Number(id))
                .filter((id) => Number.isInteger(id) && id > 0);
            }
          } catch {
            return trimmed
              .split(",")
              .map((id) => Number(id.trim()))
              .filter((id) => Number.isInteger(id) && id > 0);
          }
        }

        return [];
      };

      const excludeStudentIds = parseExcludeStudentIds(req.body.excludeStudentIds);

      if (!photo) {
        return res.status(400).json({ message: "Chưa có ảnh được upload" });
      }

      const session = await AttendanceSession.findByPk(sessionId);
      if (!session) {
        return res
          .status(404)
          .json({ message: "Buổi điểm danh không tồn tại" });
      }

      // Update session status
      await session.update({
        status: "processing",
        groupPhotoPath: `/uploads/attendance/${photo.filename}`,
      });

      // Get only students that still need recognition (exclude recognized IDs from frontend).
      const classData = await Class.findByPk(session.classId, {
        include: [
          {
            model: Student,
            as: "students",
            where:
              excludeStudentIds.length > 0
                ? { id: { [Op.notIn]: excludeStudentIds } }
                : undefined,
            required: false,
            include: [
              {
                model: FaceImage,
                as: "faceImages",
                where: { isVerified: true },
                required: false,
              },
              {
                model: User,
                as: "user",
                attributes: ["id", "fullName", "username"],
                required: false,
              },
            ],
          },
        ],
      });

      if (!classData) {
        return res.status(404).json({ message: "Lớp học không tồn tại" });
      }

      const students = ((classData as any).students || []) as any[];

      // No remaining students to process in this scan.
      if (students.length === 0) {
        const presentCount = await AttendanceRecord.count({
          where: { sessionId, status: "present" },
        });

        await session.update({
          status: "processing",
          presentCount,
          absentCount: Math.max(0, session.totalStudents - presentCount),
        });

        return res.json({
          message: "Không còn sinh viên cần xử lý",
          session: {
            id: session.id,
            totalFacesDetected: 0,
            presentCount,
            absentCount: Math.max(0, session.totalStudents - presentCount),
            attendanceRate:
              session.totalStudents > 0
                ? ((presentCount / session.totalStudents) * 100).toFixed(2) + "%"
                : "0.00%",
          },
          recognizedStudents: [],
        });
      }

      // Require at least one verified embedding
      const hasEmbeddings = students.some(
        (s: any) => Array.isArray(s.faceImages) && s.faceImages.length > 0,
      );
      if (!hasEmbeddings) {
        return res.status(400).json({
          message: "Chưa có ảnh khuôn mặt đã xác thực cho sinh viên trong lớp",
        });
      }

      // Prepare student embeddings for AI service
      const studentEmbeddings = students
        .filter(
          (student: any) =>
            Array.isArray(student.faceImages) && student.faceImages.length > 0,
        )
        .map((student: any) => ({
          studentId: student.id,
          studentCode: student.studentCode,
          embeddings: student.faceImages.map((img: any) =>
            JSON.parse(img.embeddingVector),
          ),
        }));

      if (studentEmbeddings.length === 0) {
        return res.status(400).json({
          message: "Không có embedding hợp lệ cho nhóm sinh viên cần nhận diện",
        });
      }

      // Call AI service
      const aiServiceUrl =
        process.env.AI_SERVICE_URL || "http://localhost:8000";

      const formData = new FormData();
      formData.append("image", photo.buffer, {
        filename: photo.originalname || photo.filename || "photo.jpg",
        contentType: photo.mimetype,
      });
      formData.append("student_embeddings", JSON.stringify(studentEmbeddings));
      formData.append(
        "threshold",
        process.env.FACE_RECOGNITION_THRESHOLD || "0.6",
      );

      const aiResponse = await axios.post(
        `${aiServiceUrl}/recognize-faces`,
        formData,
        {
          headers: {
            ...formData.getHeaders(),
          },
          timeout: 60000, // 60 seconds
        },
      );

      const { recognized_students = [], total_faces_detected = 0 } = aiResponse.data;

      const newlyRecognizedStudents: any[] = [];

      for (const recognized of recognized_students) {
        const studentId = Number(recognized.student_id);
        if (!Number.isInteger(studentId)) continue;

        const [record, created] = await AttendanceRecord.findOrCreate({
          where: { sessionId, studentId },
          defaults: {
            sessionId,
            studentId,
            status: "present",
            confidenceScore: recognized.confidence || null,
            detectedFacePath: recognized.face_path || null,
            checkInTime: new Date(),
          },
        });

        if (!created && record.status !== "present") {
          await record.update({
            status: "present",
            confidenceScore: recognized.confidence || record.confidenceScore || null,
            detectedFacePath: recognized.face_path || record.detectedFacePath || null,
            checkInTime: record.checkInTime || new Date(),
          });
          newlyRecognizedStudents.push(recognized);
          continue;
        }

        if (created) {
          newlyRecognizedStudents.push(recognized);
        }
      }

      const presentCount = await AttendanceRecord.count({
        where: { sessionId, status: { [Op.in]: ["present", "late"] } },
      });
      const absentCount = Math.max(0, session.totalStudents - presentCount);

      const studentLookup = new Map<number, any>();
      for (const student of students) {
        studentLookup.set(Number(student.id), student);
      }

      newlyRecognizedStudents.forEach((recognized) => {
        const studentId = Number(recognized.student_id);
        if (!Number.isInteger(studentId)) return;
        const matched = studentLookup.get(studentId);
        const name = matched?.user?.fullName || matched?.studentCode || `Student ${studentId}`;
        emitAttendanceRecognized({
          sessionId: session.id,
          userId: String(studentId),
          studentId,
          studentCode: matched?.studentCode,
          name,
          confidence: recognized.confidence || null,
          time: new Date().toISOString(),
        });
      });

      // Keep session in processing while realtime scan is running.
      await session.update({
        status: "processing",
        presentCount,
        absentCount,
      });

      logger.info(
        `Face recognition scan for session ${sessionId}: +${newlyRecognizedStudents.length} new, ${presentCount} present`,
      );

      res.json({
        message: "Điểm danh thành công",
        session: {
          id: session.id,
          totalFacesDetected: total_faces_detected,
          presentCount,
          absentCount,
          attendanceRate:
            session.totalStudents > 0
              ? ((presentCount / session.totalStudents) * 100).toFixed(2) + "%"
              : "0.00%",
        },
        recognizedStudents: newlyRecognizedStudents,
      });
    } catch (error: any) {
      // Surface AI service errors clearly
      if (axios.isAxiosError(error)) {
        logger.error("Face recognition AI error:", {
          status: error.response?.status,
          data: error.response?.data,
          message: error.message,
        });
        return res.status(error.response?.status || 500).json({
          message: "AI service error",
          error: error.response?.data || error.message,
        });
      }

      logger.error("Face recognition error:", error);

      // Update session status to failed
      if (req.body.sessionId) {
        await AttendanceSession.update(
          { status: "failed" },
          { where: { id: req.body.sessionId } },
        );
      }

      res
        .status(500)
        .json({ message: "Lỗi khi điểm danh bằng AI", error: error.message });
    }
  }

  /**
   * Điểm danh thủ công
   */
  async manualAttendance(req: AuthRequest, res: Response) {
    try {
      const { sessionId, records } = req.body;

      const session = await AttendanceSession.findByPk(sessionId);
      if (!session) {
        return res
          .status(404)
          .json({ message: "Buổi điểm danh không tồn tại" });
      }

      // Create/update records
      for (const record of records) {
        // Không cho phép hạ cấp: present > late > absent
        const existingRecord = await AttendanceRecord.findOne({
          where: { sessionId, studentId: record.studentId },
        });
        if (existingRecord) {
          if (existingRecord.status === "present" && record.status !== "present") {
            continue; // Không hạ cấp từ present
          }
          if (existingRecord.status === "late" && record.status === "absent") {
            continue; // Không hạ cấp từ late xuống absent
          }
        }

        await AttendanceRecord.upsert({
          sessionId,
          studentId: record.studentId,
          status: record.status,
          notes: record.notes,
          checkInTime: record.status === "present" || record.status === "late" ? new Date() : null,
        });
      }

      // Update session statistics - đếm present + late
      const presentCount = await AttendanceRecord.count({
        where: { sessionId, status: { [Op.in]: ["present", "late"] } },
      });
      const totalRecords = await AttendanceRecord.count({
        where: { sessionId },
      });
      const absentCount = totalRecords - presentCount;

      await session.update({
        status: "completed",
        presentCount,
        absentCount,
      });

      logger.info(`Manual attendance completed for session ${sessionId}`);
      res.json({ message: "Điểm danh thủ công thành công" });
    } catch (error: any) {
      logger.error("Manual attendance error:", error);
      res
        .status(500)
        .json({ message: "Lỗi khi điểm danh thủ công", error: error.message });
    }
  }

  /**
   * Ghi nhận điểm danh cá nhân bằng xác thực khuôn mặt
   * Ghi 1 record cho 1 sinh viên, cập nhật session tích lũy
   */
  async recordFaceAttendance(req: AuthRequest, res: Response) {
    try {
      const { sessionId, username, confidenceScore, isLate } = req.body;
      const desiredStatus = isLate ? "late" : "present";

      const session = await AttendanceSession.findByPk(sessionId);
      if (!session) {
        return res
          .status(404)
          .json({ message: "Buổi điểm danh không tồn tại" });
      }

      // Tìm student từ username (user_id trả về từ AI service)
      const user = await User.findOne({ where: { username } });
      if (!user) {
        return res
          .status(404)
          .json({ message: `Không tìm thấy người dùng với username: ${username}` });
      }

      const student = await Student.findOne({ where: { userId: user.id } });
      if (!student) {
        return res
          .status(404)
          .json({ message: `Không tìm thấy sinh viên cho username: ${username}` });
      }

      const studentId = student.id;

      // Kiểm tra sinh viên đã điểm danh trong session này chưa
      const existingRecord = await AttendanceRecord.findOne({
        where: { sessionId, studentId },
      });
      if (existingRecord && existingRecord.status === "present") {
        return res
          .status(409)
          .json({ message: "Sinh viên này đã được điểm danh rồi" });
      }
      if (existingRecord && existingRecord.status === "late" && isLate) {
        return res
          .status(409)
          .json({ message: "Sinh viên này đã được điểm danh muộn rồi" });
      }

      // Tạo/cập nhật attendance record
      await AttendanceRecord.upsert({
        sessionId,
        studentId,
        status: desiredStatus,
        confidenceScore: confidenceScore || null,
        checkInTime: new Date(),
      });

      // Đếm lại số có mặt (present + late) từ DB để đảm bảo chính xác
      const presentCount = await AttendanceRecord.count({
        where: { sessionId, status: { [Op.in]: ["present", "late"] } },
      });

      await session.update({
        presentCount,
        absentCount: Math.max(0, session.totalStudents - presentCount),
      });

      emitAttendanceRecognized({
        sessionId: session.id,
        userId: username,
        studentId,
        studentCode: student.studentCode,
        name: user.fullName,
        confidence: confidenceScore || null,
        time: new Date().toISOString(),
      });

      logger.info(
        `Face attendance recorded: session=${sessionId}, student=${studentId} (${username}), status=${desiredStatus}, confidence=${confidenceScore}`,
      );
      res.json({
        message: isLate ? "Đã ghi nhận điểm danh muộn" : "Đã ghi nhận điểm danh",
        record: { sessionId, studentId, username, status: desiredStatus, confidenceScore },
        session: {
          presentCount,
          totalStudents: session.totalStudents,
        },
      });
    } catch (error: any) {
      logger.error("Record face attendance error:", error);
      res.status(500).json({
        message: "Lỗi khi ghi nhận điểm danh",
        error: error.message,
      });
    }
  }

  /**
   * Hoàn thành buổi điểm danh
   */
  async completeSession(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;

      const session = await AttendanceSession.findByPk(id as string);
      if (!session) {
        return res
          .status(404)
          .json({ message: "Buổi điểm danh không tồn tại" });
      }

      // Lấy tất cả sinh viên đã ghi nhận trong lớp
      const enrolledStudents = await ClassStudent.findAll({
        where: { classId: session.classId },
        attributes: ["studentId"],
      });
      const enrolledStudentIds = enrolledStudents.map((cs) => cs.studentId);

      // Lấy danh sách sinh viên đã có record
      const existingRecords = await AttendanceRecord.findAll({
        where: { sessionId: id },
        attributes: ["studentId"],
      });
      const recordedStudentIds = new Set(existingRecords.map((r) => (r as any).studentId));

      // Tạo record absent cho sinh viên chưa có record
      const absentRecords = enrolledStudentIds
        .filter((sid) => !recordedStudentIds.has(sid))
        .map((studentId) => ({
          sessionId: Number(id),
          studentId,
          status: "absent" as const,
        }));

      if (absentRecords.length > 0) {
        await AttendanceRecord.bulkCreate(absentRecords, { ignoreDuplicates: true });
      }

      // Đếm lại từ DB (present + late)
      const presentCount = await AttendanceRecord.count({
        where: { sessionId: id, status: { [Op.in]: ["present", "late"] } },
      });
      const absentCount = await AttendanceRecord.count({
        where: { sessionId: id, status: "absent" },
      });

      await session.update({
        status: "completed",
        presentCount,
        absentCount,
        totalStudents: enrolledStudentIds.length,
      });

      logger.info(`Attendance session ${id} completed: ${presentCount}/${enrolledStudentIds.length} present`);
      res.json({
        message: "Đã hoàn thành buổi điểm danh",
        session: {
          id: session.id,
          status: "completed",
          presentCount,
          absentCount,
          totalStudents: enrolledStudentIds.length,
        },
      });
    } catch (error: any) {
      logger.error("Complete session error:", error);
      res.status(500).json({
        message: "Lỗi khi hoàn thành buổi điểm danh",
        error: error.message,
      });
    }
  }

  /**
   * Xóa buổi điểm danh
   */
  async deleteSession(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;

      const session = await AttendanceSession.findByPk(id as string);
      if (!session) {
        return res
          .status(404)
          .json({ message: "Buổi điểm danh không tồn tại" });
      }

      // Xóa tất cả records trước (cascade sẽ xử lý, nhưng explicit cho rõ ràng)
      await AttendanceRecord.destroy({ where: { sessionId: id } });
      await session.destroy();

      logger.info(`Attendance session ${id} deleted`);
      res.json({ message: "Đã xóa buổi điểm danh" });
    } catch (error: any) {
      logger.error("Delete session error:", error);
      res.status(500).json({
        message: "Lỗi khi xóa buổi điểm danh",
        error: error.message,
      });
    }
  }

  /**
   * Báo cáo thống kê theo lớp
   */
  async getClassReport(req: AuthRequest, res: Response) {
    try {
      const { classId } = req.params;

      const sessions = await AttendanceSession.findAll({
        where: { classId, status: "completed" },
        include: [{ model: AttendanceRecord, as: "records" }],
      });

      const totalSessions = sessions.length;
      const totalPresent = sessions.reduce((sum, s) => sum + s.presentCount, 0);
      const totalAbsent = sessions.reduce((sum, s) => sum + s.absentCount, 0);
      const attendanceRate =
        totalSessions > 0
          ? ((totalPresent / (totalPresent + totalAbsent)) * 100).toFixed(2)
          : 0;

      res.json({
        classId,
        totalSessions,
        totalPresent,
        totalAbsent,
        attendanceRate: attendanceRate + "%",
        sessions: sessions.map((s) => ({
          id: s.id,
          date: s.sessionDate,
          time: s.sessionTime,
          presentCount: s.presentCount,
          absentCount: s.absentCount,
        })),
      });
    } catch (error: any) {
      logger.error("Get class report error:", error);
      res
        .status(500)
        .json({ message: "Lỗi khi lấy báo cáo", error: error.message });
    }
  }

  /**
   * Báo cáo thống kê theo sinh viên
   */
  async getStudentReport(req: AuthRequest, res: Response) {
    try {
      const { studentId } = req.params;

      const records = await AttendanceRecord.findAll({
        where: { studentId },
        include: [
          {
            model: AttendanceSession,
            as: "session",
            include: [{ model: Class, as: "class" }],
          },
        ],
      });

      const totalRecords = records.length;
      const presentCount = records.filter((r) => r.status === "present").length;
      const absentCount = records.filter((r) => r.status === "absent").length;
      const lateCount = records.filter((r) => r.status === "late").length;
      const attendanceRate =
        totalRecords > 0 ? ((presentCount / totalRecords) * 100).toFixed(2) : 0;

      res.json({
        studentId,
        totalRecords,
        presentCount,
        absentCount,
        lateCount,
        attendanceRate: attendanceRate + "%",
        records: records.map((r) => ({
          sessionId: r.sessionId,
          date: (r as any).session.sessionDate,
          className: (r as any).session.class.className,
          status: r.status,
          confidenceScore: r.confidenceScore,
        })),
      });
    } catch (error: any) {
      logger.error("Get student report error:", error);
      res
        .status(500)
        .json({ message: "Lỗi khi lấy báo cáo", error: error.message });
    }
  }

  /**
   * Check-out bằng xác thực khuôn mặt
   * Ghi nhận thời gian ra cho 1 sinh viên
   */
  async checkoutFaceAttendance(req: AuthRequest, res: Response) {
    try {
      const { sessionId, username, confidenceScore } = req.body;

      const session = await AttendanceSession.findByPk(sessionId);
      if (!session) {
        return res
          .status(404)
          .json({ message: "Buổi điểm danh không tồn tại" });
      }

      // Tìm student từ username
      const user = await User.findOne({ where: { username } });
      if (!user) {
        return res
          .status(404)
          .json({ message: `Không tìm thấy người dùng với username: ${username}` });
      }

      const student = await Student.findOne({ where: { userId: user.id } });
      if (!student) {
        return res
          .status(404)
          .json({ message: `Không tìm thấy sinh viên cho username: ${username}` });
      }

      const studentId = student.id;

      // Kiểm tra sinh viên đã check-in chưa
      const existingRecord = await AttendanceRecord.findOne({
        where: { sessionId, studentId },
      });

      if (!existingRecord) {
        return res
          .status(400)
          .json({ message: "Sinh viên chưa check-in, không thể check-out" });
      }

      if (existingRecord.status === "absent") {
        return res
          .status(400)
          .json({ message: "Sinh viên đang ở trạng thái vắng mặt, không thể check-out" });
      }

      if (existingRecord.checkOutTime) {
        return res
          .status(409)
          .json({ message: "Sinh viên này đã check-out rồi" });
      }

      // Tính duration (phút)
      const checkOutTime = new Date();
      const checkInTime = new Date(existingRecord.checkInTime);
      const durationMs = checkOutTime.getTime() - checkInTime.getTime();
      const durationMinutes = Math.round(durationMs / 60000);

      await existingRecord.update({
        checkOutTime,
        checkOutConfidenceScore: confidenceScore || null,
        durationMinutes,
      });

      emitAttendanceCheckout({
        sessionId,
        studentId,
        studentCode: student.studentCode,
        name: user.fullName,
        checkOutTime: checkOutTime.toISOString(),
        durationMinutes,
        confidenceScore: confidenceScore || null,
      });

      logger.info(
        `Face checkout recorded: session=${sessionId}, student=${studentId} (${username}), duration=${durationMinutes}min`,
      );

      res.json({
        message: "Đã ghi nhận check-out",
        record: {
          sessionId,
          studentId,
          username,
          checkOutTime,
          durationMinutes,
          confidenceScore,
        },
      });
    } catch (error: any) {
      logger.error("Checkout face attendance error:", error);
      res.status(500).json({
        message: "Lỗi khi ghi nhận check-out",
        error: error.message,
      });
    }
  }

  /**
   * Check-out thủ công cho nhiều sinh viên
   */
  async manualCheckout(req: AuthRequest, res: Response) {
    try {
      const { sessionId, records } = req.body;

      const session = await AttendanceSession.findByPk(sessionId);
      if (!session) {
        return res
          .status(404)
          .json({ message: "Buổi điểm danh không tồn tại" });
      }

      const results: { studentId: number; success: boolean; message: string; durationMinutes?: number }[] = [];

      for (const record of records) {
        const existingRecord = await AttendanceRecord.findOne({
          where: { sessionId, studentId: record.studentId },
        });

        if (!existingRecord) {
          results.push({
            studentId: record.studentId,
            success: false,
            message: "Sinh viên chưa check-in",
          });
          continue;
        }

        if (existingRecord.status === "absent") {
          results.push({
            studentId: record.studentId,
            success: false,
            message: "Sinh viên đang ở trạng thái vắng mặt",
          });
          continue;
        }

        if (existingRecord.checkOutTime) {
          results.push({
            studentId: record.studentId,
            success: false,
            message: "Sinh viên đã check-out rồi",
          });
          continue;
        }

        // Tính duration (phút)
        const checkOutTime = new Date();
        const checkInTime = new Date(existingRecord.checkInTime);
        const durationMs = checkOutTime.getTime() - checkInTime.getTime();
        const durationMinutes = Math.round(durationMs / 60000);

        await existingRecord.update({
          checkOutTime,
          durationMinutes,
        });

        results.push({
          studentId: record.studentId,
          success: true,
          message: "Đã check-out",
          durationMinutes,
        });
      }

      const successCount = results.filter((r) => r.success).length;
      logger.info(`Manual checkout for session ${sessionId}: ${successCount}/${records.length} success`);

      res.json({
        message: `Đã check-out ${successCount}/${records.length} sinh viên`,
        results,
      });
    } catch (error: any) {
      logger.error("Manual checkout error:", error);
      res
        .status(500)
        .json({ message: "Lỗi khi check-out thủ công", error: error.message });
    }
  }

  /**
   * Xuất báo cáo thống kê theo lớp ra file Excel/CSV
   */
  async exportClassReport(req: AuthRequest, res: Response) {
    try {
      const { classId } = req.params;
      const format = (req.query.format as string) || "xlsx";

      const classData = await Class.findByPk(classId as string);
      if (!classData) {
        return res.status(404).json({ message: "Lớp học không tồn tại" });
      }

      const sessions = await AttendanceSession.findAll({
        where: { classId, status: "completed" },
        include: [
          {
            model: AttendanceRecord,
            as: "records",
            include: [
              {
                model: Student,
                as: "student",
                include: [
                  {
                    model: User,
                    as: "user",
                    attributes: ["fullName", "username"],
                  },
                ],
              },
            ],
          },
        ],
        order: [["sessionDate", "ASC"]],
      });

      const totalSessions = sessions.length;
      const totalPresent = sessions.reduce((sum, s) => sum + s.presentCount, 0);
      const totalAbsent = sessions.reduce((sum, s) => sum + s.absentCount, 0);
      const attendanceRate =
        totalSessions > 0
          ? ((totalPresent / (totalPresent + totalAbsent)) * 100).toFixed(2)
          : "0.00";

      // Sheet 1: Tổng hợp
      const summaryData = [
        ["Báo cáo điểm danh lớp", classData.className],
        ["Mã lớp", classData.classCode],
        ["Môn học", classData.subject],
        [],
        ["Tổng số buổi học", totalSessions],
        ["Tổng lượt có mặt", totalPresent],
        ["Tổng lượt vắng mặt", totalAbsent],
        ["Tỷ lệ đi học trung bình", attendanceRate + "%"],
        [],
        ["Danh sách buổi học"],
        ["STT", "Ngày", "Giờ", "Có mặt", "Vắng mặt", "Tỷ lệ"],
      ];

      sessions.forEach((s, idx) => {
        const total = s.presentCount + s.absentCount;
        const rate = total > 0 ? ((s.presentCount / total) * 100).toFixed(1) + "%" : "0%";
        summaryData.push([
          (idx + 1) as any,
          s.sessionDate as any,
          s.sessionTime as any,
          s.presentCount as any,
          s.absentCount as any,
          rate as any,
        ]);
      });

      // Sheet 2: Chi tiết
      const STATUS_LABELS: Record<string, string> = {
        present: "Có mặt",
        absent: "Vắng",
        late: "Muộn",
        excused: "Có phép",
        left_early: "Về sớm",
      };

      const detailHeaders = [
        "Ngày",
        "Giờ buổi học",
        "Mã SV",
        "Họ tên",
        "Trạng thái",
        "Độ tin cậy (%)",
        "Giờ check-in",
        "Giờ check-out",
        "Thời lượng (phút)",
      ];
      const detailData: any[][] = [detailHeaders];

      for (const session of sessions) {
        const records = (session.records || []) as any[];
        for (const record of records) {
          const student = record.student;
          detailData.push([
            session.sessionDate,
            session.sessionTime,
            student?.studentCode || "",
            student?.user?.fullName || "",
            STATUS_LABELS[record.status] || record.status,
            record.confidenceScore
              ? (Number(record.confidenceScore) * 100).toFixed(1)
              : "",
            record.checkInTime
              ? new Date(record.checkInTime).toLocaleTimeString("vi-VN")
              : "",
            record.checkOutTime
              ? new Date(record.checkOutTime).toLocaleTimeString("vi-VN")
              : "",
            record.durationMinutes ?? "",
          ]);
        }
      }

      const wb = XLSX.utils.book_new();
      const wsSummary = XLSX.utils.aoa_to_sheet(summaryData);
      const wsDetail = XLSX.utils.aoa_to_sheet(detailData);
      XLSX.utils.book_append_sheet(wb, wsSummary, "Tổng hợp");
      XLSX.utils.book_append_sheet(wb, wsDetail, "Chi tiết");

      const fileName = `bao-cao-lop-${classData.classCode}-${new Date().toISOString().split("T")[0]}`;

      if (format === "csv") {
        const csvContent = XLSX.utils.sheet_to_csv(wsDetail);
        res.setHeader("Content-Type", "text/csv; charset=utf-8");
        res.setHeader("Content-Disposition", `attachment; filename="${fileName}.csv"`);
        res.send("\uFEFF" + csvContent);
      } else {
        const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
        res.setHeader(
          "Content-Type",
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        );
        res.setHeader("Content-Disposition", `attachment; filename="${fileName}.xlsx"`);
        res.send(buffer);
      }
    } catch (error: any) {
      logger.error("Export class report error:", error);
      res
        .status(500)
        .json({ message: "Lỗi khi xuất báo cáo", error: error.message });
    }
  }

  /**
   * Xuất báo cáo thống kê theo sinh viên ra file Excel/CSV
   */
  async exportStudentReport(req: AuthRequest, res: Response) {
    try {
      const { studentId } = req.params;
      const format = (req.query.format as string) || "xlsx";

      const student = await Student.findByPk(studentId as string, {
        include: [
          {
            model: User,
            as: "user",
            attributes: ["fullName", "username"],
          },
        ],
      });
      if (!student) {
        return res.status(404).json({ message: "Sinh viên không tồn tại" });
      }

      const records = await AttendanceRecord.findAll({
        where: { studentId },
        include: [
          {
            model: AttendanceSession,
            as: "session",
            include: [{ model: Class, as: "class" }],
          },
        ],
        order: [[{ model: AttendanceSession, as: "session" }, "sessionDate", "ASC"]],
      });

      const totalRecords = records.length;
      const presentCount = records.filter((r) => r.status === "present").length;
      const absentCount = records.filter((r) => r.status === "absent").length;
      const lateCount = records.filter((r) => r.status === "late").length;
      const excusedCount = records.filter((r) => r.status === "excused").length;
      const attendanceRate =
        totalRecords > 0 ? ((presentCount / totalRecords) * 100).toFixed(2) : "0.00";

      const studentName = (student as any).user?.fullName || student.studentCode;

      // Sheet 1: Tổng hợp
      const summaryData = [
        ["Báo cáo điểm danh cá nhân"],
        ["Mã sinh viên", student.studentCode],
        ["Họ tên", studentName],
        [],
        ["Tổng số buổi", totalRecords],
        ["Có mặt", presentCount],
        ["Vắng", absentCount],
        ["Muộn", lateCount],
        ["Có phép", excusedCount],
        ["Tỷ lệ chuyên cần", attendanceRate + "%"],
      ];

      // Sheet 2: Chi tiết
      const STATUS_LABELS: Record<string, string> = {
        present: "Có mặt",
        absent: "Vắng",
        late: "Muộn",
        excused: "Có phép",
        left_early: "Về sớm",
      };

      const detailHeaders = [
        "STT",
        "Ngày",
        "Lớp",
        "Trạng thái",
        "Độ tin cậy (%)",
        "Giờ check-in",
        "Giờ check-out",
        "Thời lượng (phút)",
      ];
      const detailData: any[][] = [detailHeaders];

      records.forEach((r, idx) => {
        const session = (r as any).session;
        detailData.push([
          idx + 1,
          session?.sessionDate || "",
          session?.class?.className || "",
          STATUS_LABELS[r.status] || r.status,
          r.confidenceScore
            ? (Number(r.confidenceScore) * 100).toFixed(1)
            : "",
          r.checkInTime
            ? new Date(r.checkInTime).toLocaleTimeString("vi-VN")
            : "",
          r.checkOutTime
            ? new Date(r.checkOutTime).toLocaleTimeString("vi-VN")
            : "",
          r.durationMinutes ?? "",
        ]);
      });

      const wb = XLSX.utils.book_new();
      const wsSummary = XLSX.utils.aoa_to_sheet(summaryData);
      const wsDetail = XLSX.utils.aoa_to_sheet(detailData);
      XLSX.utils.book_append_sheet(wb, wsSummary, "Tổng hợp");
      XLSX.utils.book_append_sheet(wb, wsDetail, "Chi tiết");

      const fileName = `bao-cao-sv-${student.studentCode}-${new Date().toISOString().split("T")[0]}`;

      if (format === "csv") {
        const csvContent = XLSX.utils.sheet_to_csv(wsDetail);
        res.setHeader("Content-Type", "text/csv; charset=utf-8");
        res.setHeader("Content-Disposition", `attachment; filename="${fileName}.csv"`);
        res.send("\uFEFF" + csvContent);
      } else {
        const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
        res.setHeader(
          "Content-Type",
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        );
        res.setHeader("Content-Disposition", `attachment; filename="${fileName}.xlsx"`);
        res.send(buffer);
      }
    } catch (error: any) {
      logger.error("Export student report error:", error);
      res
        .status(500)
        .json({ message: "Lỗi khi xuất báo cáo", error: error.message });
    }
  }

  /**
   * Cập nhật trạng thái điểm danh của 1 sinh viên trong 1 buổi
   * Dành cho admin/teacher chỉnh sửa thủ công
   */
  async updateRecordStatus(req: AuthRequest, res: Response) {
    try {
      const { recordId } = req.params;
      const { status, notes } = req.body;

      const validStatuses = ["present", "absent", "late", "excused", "left_early"];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({
          message: `Trạng thái không hợp lệ. Cho phép: ${validStatuses.join(", ")}`,
        });
      }

      // Tìm record - nếu recordId âm thì đây là virtual record (chưa có trong DB)
      const numericId = Number(recordId);

      let record: AttendanceRecord | null = null;

      if (numericId > 0) {
        record = await AttendanceRecord.findByPk(numericId);
      }

      if (!record && numericId < 0) {
        // Virtual record: studentId = -recordId, cần tìm sessionId từ request body
        const { sessionId } = req.body;
        if (!sessionId) {
          return res.status(400).json({ message: "Thiếu sessionId cho bản ghi ảo" });
        }

        const studentId = Math.abs(numericId);

        // Tạo record mới trong DB
        record = await AttendanceRecord.create({
          sessionId,
          studentId,
          status,
          notes: notes || null,
          checkInTime: (status === "present" || status === "late") ? new Date() : null,
        });

        // Cập nhật thống kê session
        const session = await AttendanceSession.findByPk(sessionId);
        if (session) {
          const presentCount = await AttendanceRecord.count({
            where: { sessionId, status: { [Op.in]: ["present", "late"] } },
          });
          const absentCount = await AttendanceRecord.count({
            where: { sessionId, status: "absent" },
          });
          await session.update({ presentCount, absentCount });
        }

        logger.info(`Created attendance record for virtual entry: student=${studentId}, session=${sessionId}, status=${status}`);
        return res.json({
          message: "Đã cập nhật trạng thái điểm danh",
          record: { id: record.id, status: record.status },
        });
      }

      if (!record) {
        return res.status(404).json({ message: "Không tìm thấy bản ghi điểm danh" });
      }

      const oldStatus = record.status;

      // Cập nhật trạng thái
      const updateData: any = { status };
      if (notes !== undefined) updateData.notes = notes;

      // Nếu chuyển sang present/late mà chưa có checkInTime → gán thời gian hiện tại
      if ((status === "present" || status === "late") && !record.checkInTime) {
        updateData.checkInTime = new Date();
      }

      // Nếu chuyển sang absent → xóa checkInTime/checkOutTime
      if (status === "absent") {
        updateData.checkInTime = null;
        updateData.checkOutTime = null;
        updateData.durationMinutes = null;
      }

      await record.update(updateData);

      // Cập nhật lại thống kê session
      const sessionId = record.sessionId;
      const session = await AttendanceSession.findByPk(sessionId);
      if (session) {
        const presentCount = await AttendanceRecord.count({
          where: { sessionId, status: { [Op.in]: ["present", "late"] } },
        });
        const absentCount = await AttendanceRecord.count({
          where: { sessionId, status: "absent" },
        });
        await session.update({ presentCount, absentCount });
      }

      logger.info(
        `Attendance record ${recordId} updated: ${oldStatus} → ${status}`,
      );

      res.json({
        message: "Đã cập nhật trạng thái điểm danh",
        record: { id: record.id, status: record.status },
      });
    } catch (error: any) {
      logger.error("Update record status error:", error);
      res.status(500).json({
        message: "Lỗi khi cập nhật trạng thái",
        error: error.message,
      });
    }
  }
}