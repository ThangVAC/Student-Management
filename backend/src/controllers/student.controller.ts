import { Response } from "express";
import { Student } from "../models/Student";
import { User } from "../models/User";
import { Class } from "../models/Class";
import { FaceImage } from "../models/FaceImage";
import { AuthRequest } from "../middleware/auth";
import axios from "axios";
import logger from "../utils/logger";
import { userService } from "../services/userService";
import * as XLSX from "xlsx";
import bcrypt from "bcrypt";

// Helper: create student user and activate immediately (admin created)
async function createAndActivate(data: Parameters<typeof userService.createUser>[0]) {
  const user = await userService.createUser(data);
  await User.update({ isActive: true }, { where: { id: user.id } });
  return user;
}

export class StudentController {
  async getAll(req: AuthRequest, res: Response) {
    try {
      const { page = 1, limit = 20 } = req.query;
      const offset = (Number(page) - 1) * Number(limit);

      const { count, rows } = await Student.findAndCountAll({
        include: [
          {
            model: User,
            as: "user",
            attributes: { exclude: ["passwordHash"] },
          },
        ],
        limit: Number(limit),
        offset,
        order: [["created_at", "DESC"]],
      });

      res.json({
        students: rows,
        pagination: {
          total: count,
          page: Number(page),
          limit: Number(limit),
          totalPages: Math.ceil(count / Number(limit)),
        },
      });
    } catch (error: any) {
      logger.error("Get students error:", error);
      res.status(500).json({
        message: "Lỗi khi lấy danh sách sinh viên",
        error: error.message,
      });
    }
  }

  async getById(req: AuthRequest, res: Response) {
    try {
      const student = await Student.findByPk(req.params.id as string, {
        include: [
          {
            model: User,
            as: "user",
            attributes: { exclude: ["passwordHash"] },
          },
          { model: FaceImage, as: "faceImages" },
        ],
      });

      if (!student) {
        return res.status(404).json({ message: "Sinh viên không tồn tại" });
      }

      res.json({ student });
    } catch (error: any) {
      logger.error("Get student error:", error);
      res.status(500).json({
        message: "Lỗi khi lấy thông tin sinh viên",
        error: error.message,
      });
    }
  }

  async getByCode(req: AuthRequest, res: Response) {
    try {
      const student = await Student.findOne({
        where: { studentCode: req.params.studentCode },
        include: [
          {
            model: User,
            as: "user",
            attributes: { exclude: ["passwordHash"] },
          },
          {
            model: Class,
            as: "enrolledClasses",
            attributes: ["id", "className", "classCode"],
            through: { attributes: [] },
          },
        ],
      });

      if (!student) {
        return res.status(404).json({ message: "Sinh viên không tồn tại" });
      }

      res.json({ student });
    } catch (error: any) {
      logger.error("Get student by code error:", error);
      res.status(500).json({
        message: "Lỗi khi lấy thông tin sinh viên",
        error: error.message,
      });
    }
  }

  async create(req: AuthRequest, res: Response) {
    try {
      const {
        username, email, password, fullName, phone,
        studentCode, dateOfBirth, gender, address, enrollmentYear, major,
      } = req.body;

      if (!username || !email || !password || !fullName) {
        return res.status(400).json({ message: "Thiếu thông tin bắt buộc: username, email, password, fullName" });
      }

      const user = await createAndActivate({
        username, email, password, fullName, phone,
        roleName: "student",
        studentCode,
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined,
        gender, address,
        enrollmentYear: enrollmentYear ? parseInt(enrollmentYear) : undefined,
        major,
      } as any);

      logger.info(`Student created: ${email}`);
      res.status(201).json({ message: "Tạo sinh viên thành công", user });
    } catch (error: any) {
      logger.error("Create student error:", error);
      if (error.message?.includes("đã tồn tại") || error.message?.includes("đã được sử dụng")) {
        return res.status(400).json({ message: error.message });
      }
      res.status(500).json({ message: "Lỗi khi tạo sinh viên", error: error.message });
    }
  }

  async importStudents(req: AuthRequest, res: Response) {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "Vui lòng upload file Excel" });
      }

      const ext = req.file.originalname.split(".").pop()?.toLowerCase();
      let workbook: XLSX.WorkBook;
      if (ext === "csv") {
        // Strip UTF-8 BOM (\uFEFF) that Excel/editors often prepend to CSV files
        const csvText = req.file.buffer.toString("utf-8").replace(/^\uFEFF/, "");
        workbook = XLSX.read(csvText, { type: "string" });
      } else {
        workbook = XLSX.read(req.file.buffer, { type: "buffer" });
      }
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      // raw: false → forces all values to strings, preserving leading zeros (e.g. phone numbers)
      // Normalize header keys — trim whitespace and strip any residual BOM
      const rawRows: any[] = XLSX.utils.sheet_to_json(sheet, { defval: "", raw: false });
      const rows: any[] = rawRows.map((row) => {
        const normalized: any = {};
        for (const key of Object.keys(row)) {
          normalized[key.replace(/^\uFEFF/, "").trim()] = row[key];
        }
        return normalized;
      });

      if (rows.length === 0) {
        return res.status(400).json({ message: "File Excel không có dữ liệu" });
      }

      const results: { success: any[]; errors: any[] } = { success: [], errors: [] };

      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        const rowNum = i + 2; // header = row 1

        const username = String(row["username"] || row["Tên đăng nhập"] || "").trim();
        const email = String(row["email"] || row["Email"] || "").trim();
        const password = String(row["password"] || row["Mật khẩu"] || "").trim();
        const fullName = String(row["fullName"] || row["Họ và tên"] || "").trim();
        const phone = String(row["phone"] || row["Số điện thoại"] || "").trim();
        const studentCode = String(row["studentCode"] || row["Mã sinh viên"] || "").trim();
        const major = String(row["major"] || row["Ngành học"] || "").trim();
        const enrollmentYear = row["enrollmentYear"] || row["Năm nhập học"];
        const gender = String(row["gender"] || row["Giới tính"] || "").trim();

        if (!username || !email || !password || !fullName) {
          results.errors.push({ row: rowNum, message: `Hàng ${rowNum}: Thiếu username/email/password/fullName` });
          continue;
        }

        try {
          const user = await createAndActivate({
            username, email, password, fullName,
            phone: phone || undefined,
            roleName: "student",
            studentCode: studentCode || undefined,
            major: major || undefined,
            enrollmentYear: enrollmentYear ? parseInt(enrollmentYear) : undefined,
            gender: (["male","female","other"].includes(gender) ? gender : undefined) as any,
            isActive: true,
          } as any);
          results.success.push({ row: rowNum, username, email, fullName });
        } catch (err: any) {
          results.errors.push({ row: rowNum, message: `Hàng ${rowNum}: ${err.message}` });
        }
      }

      res.json({
        message: `Import hoàn tất: ${results.success.length} thành công, ${results.errors.length} lỗi`,
        success: results.success,
        errors: results.errors,
      });
    } catch (error: any) {
      logger.error("Import students error:", error);
      res.status(500).json({ message: "Lỗi khi import sinh viên", error: error.message });
    }
  }

  async update(req: AuthRequest, res: Response) {
    try {
      const student = await Student.findByPk(req.params.id as string, {
        include: [{ model: User, as: "user" }],
      });
      if (!student) {
        return res.status(404).json({ message: "Sinh viên không tồn tại" });
      }

      // Cập nhật thông tin Student
      const { fullName, email, phone, password, ...studentFields } = req.body;
      if (Object.keys(studentFields).length > 0) {
        await student.update(studentFields);
      }

      // Cập nhật thông tin User (fullName, email, phone, password)
      if (student.user && (fullName || email || phone || password)) {
        const userUpdate: any = {};
        if (fullName) userUpdate.fullName = fullName;
        if (email) userUpdate.email = email;
        if (phone) userUpdate.phone = phone;
        if (password) {
          if (password.length < 6) {
            return res.status(400).json({ message: "Mật khẩu phải có ít nhất 6 ký tự" });
          }
          userUpdate.passwordHash = await bcrypt.hash(password, 10);
        }
        await student.user.update(userUpdate);
      }

      // Reload with user info (exclude passwordHash)
      const updatedStudent = await Student.findByPk(student.id, {
        include: [
          { model: User, as: "user", attributes: { exclude: ["passwordHash"] } },
        ],
      });

      logger.info(`Student updated: ${student.studentCode}`);
      res.json({ message: "Cập nhật sinh viên thành công", student: updatedStudent });
    } catch (error: any) {
      logger.error("Update student error:", error);
      res
        .status(500)
        .json({ message: "Lỗi khi cập nhật sinh viên", error: error.message });
    }
  }

  async delete(req: AuthRequest, res: Response) {
    try {
      const student = await Student.findByPk(req.params.id as string);
      if (!student) {
        return res.status(404).json({ message: "Sinh viên không tồn tại" });
      }

      await student.destroy();
      logger.info(`Student deleted: ${student.studentCode}`);
      res.json({ message: "Xoá sinh viên thành công" });
    } catch (error: any) {
      logger.error("Delete student error:", error);
      res
        .status(500)
        .json({ message: "Lỗi khi xoá sinh viên", error: error.message });
    }
  }

  /**
   * Upload ảnh khuôn mặt và trích xuất embedding
   * BẢO MẬT: Chỉ admin hoặc chính sinh viên đó mới có thể upload
   */
  async uploadFaces(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      const files = req.files as Express.Multer.File[];

      if (!files || files.length === 0) {
        return res
          .status(400)
          .json({ message: "Chưa có file ảnh nào được upload" });
      }

      // Kiểm tra số lượng ảnh tối thiểu và tối đa
      if (files.length < 3) {
        return res
          .status(400)
          .json({ message: "Cần tối thiểu 3 ảnh khuôn mặt" });
      }

      if (files.length > 10) {
        return res
          .status(400)
          .json({ message: "Chỉ được upload tối đa 10 ảnh" });
      }

      const student = await Student.findByPk(id as string);
      if (!student) {
        return res.status(404).json({ message: "Sinh viên không tồn tại" });
      }

      // BẢO MẬT: Kiểm tra quyền - chỉ admin hoặc chính sinh viên đó
      const userRole = await req.user?.getRole();
      if (
        userRole?.name !== "admin" &&
        req.user?.studentId !== parseInt(id as string)
      ) {
        // Xóa files đã upload để tránh rò rỉ dữ liệu
        files.forEach((file) => {
          const fs = require("fs");
          if (fs.existsSync(file.path)) {
            fs.unlinkSync(file.path);
          }
        });
        return res
          .status(403)
          .json({ message: "Không có quyền upload ảnh cho sinh viên này" });
      }

      // Call AI service to extract embeddings
      const aiServiceUrl =
        process.env.AI_SERVICE_URL || "http://localhost:8000";
      const uploadedFaces = [];
      const failedFiles = [];

      for (const file of files) {
        try {
          // BẢO MẬT: Kiểm tra lại file type
          const allowedTypes = ["image/jpeg", "image/jpg", "image/png"];
          if (!allowedTypes.includes(file.mimetype)) {
            failedFiles.push(file.filename);
            continue;
          }

          // Send to AI service
          const formData = new FormData();
          const blob = new Blob([new Uint8Array(file.buffer)]);
          formData.append("image", blob, file.filename);

          const aiResponse = await axios.post(
            `${aiServiceUrl}/extract-embedding`,
            formData,
            {
              headers: { "Content-Type": "multipart/form-data" },
              timeout: 30000, // 30 seconds timeout
            },
          );

          const { embedding, quality_score } = aiResponse.data;

          // BẢO MẬT: Validate embedding data
          if (
            !embedding ||
            !Array.isArray(embedding) ||
            embedding.length === 0
          ) {
            logger.warn(`Invalid embedding for file ${file.filename}`);
            failedFiles.push(file.filename);
            continue;
          }

          // Save to database với embedding được stringify an toàn
          const faceImage = await FaceImage.create({
            studentId: id,
            imagePath: `/uploads/faces/${file.filename}`,
            embeddingVector: JSON.stringify(embedding), // Mã hóa embedding
            qualityScore: quality_score,
            isVerified: quality_score > 0.7,
          });

          uploadedFaces.push(faceImage);
          logger.info(
            `Face image uploaded for student ${id}: ${file.filename}, quality: ${quality_score}`,
          );
        } catch (aiError: any) {
          logger.error(
            `AI processing error for file ${file.filename}:`,
            aiError.message,
          );
          failedFiles.push(file.filename);
          // Continue with other files
        }
      }

      // Log kết quả
      logger.info(
        `Uploaded ${uploadedFaces.length}/${files.length} face images for student ${id}`,
      );

      res.status(201).json({
        message: `Upload thành công ${uploadedFaces.length}/${files.length} ảnh`,
        faces: uploadedFaces,
        failed: failedFiles.length > 0 ? failedFiles : undefined,
      });
    } catch (error: any) {
      logger.error("Upload faces error:", error);
      res
        .status(500)
        .json({ message: "Lỗi khi upload ảnh", error: error.message });
    }
  }

  /**
   * Lấy danh sách ảnh khuôn mặt
   */
  async getFaces(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;

      const faces = await FaceImage.findAll({
        where: { studentId: id },
        order: [["uploadedAt", "DESC"]],
      });

      res.json({ faces });
    } catch (error: any) {
      logger.error("Get faces error:", error);
      res
        .status(500)
        .json({ message: "Lỗi khi lấy danh sách ảnh", error: error.message });
    }
  }

  /**
   * Xóa ảnh khuôn mặt
   * BẢO MẬT: Chỉ admin hoặc chính sinh viên đó mới có thể xóa
   */
  async deleteFace(req: AuthRequest, res: Response) {
    try {
      const { id, faceId } = req.params;

      // Tìm ảnh khuôn mặt
      const face = await FaceImage.findOne({
        where: { id: faceId, studentId: id },
      });

      if (!face) {
        return res
          .status(404)
          .json({ message: "Không tìm thấy ảnh khuôn mặt" });
      }

      // BẢO MẬT: Kiểm tra quyền
      const userRole = await req.user?.getRole();
      if (
        userRole?.name !== "admin" &&
        req.user?.studentId !== parseInt(id as string)
      ) {
        return res.status(403).json({ message: "Không có quyền xóa ảnh này" });
      }

      // Xóa file vật lý
      const fs = require("fs");
      const path = require("path");
      const fullPath = path.join(
        __dirname,
        "../../uploads/faces",
        path.basename(face.imagePath),
      );

      if (fs.existsSync(fullPath)) {
        fs.unlinkSync(fullPath);
        logger.info(`Deleted face image file: ${fullPath}`);
      }

      // Xóa record trong database
      await face.destroy();
      logger.info(`Face image deleted for student ${id}: ${faceId}`);

      res.json({ message: "Đã xóa ảnh khuôn mặt thành công" });
    } catch (error: any) {
      logger.error("Delete face error:", error);
      res
        .status(500)
        .json({ message: "Lỗi khi xóa ảnh", error: error.message });
    }
  }
}
