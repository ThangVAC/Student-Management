import { Transaction, Op } from "sequelize";
import bcrypt from "bcrypt";
import { sequelize } from "../config/database";
import { User } from "../models/User";
import { Student } from "../models/Student";
import { Teacher } from "../models/Teacher";
import { Role } from "../models/Role";
import logger from "../utils/logger";

interface CreateUserData {
  username: string;
  email: string;
  password: string;
  fullName: string;
  phone?: string;
  roleName: "admin" | "teacher" | "student";

  // Student specific
  studentCode?: string;
  dateOfBirth?: Date;
  gender?: "male" | "female" | "other";
  address?: string;
  enrollmentYear?: number;
  major?: string;

  // Teacher specific
  teacherCode?: string;
  department?: string;
  specialization?: string;
  bio?: string;
}

export class UserService {
  /**
   * Tự động tạo mã sinh viên theo format: SV{year}{sequence}
   * Ví dụ: SV2024001, SV2024002
   */
  private async generateStudentCode(enrollmentYear?: number): Promise<string> {
    const year = enrollmentYear || new Date().getFullYear();

    // Tìm mã sinh viên cuối cùng trong năm
    const lastStudent = await Student.findOne({
      where: {
        studentCode: {
          [Op.like]: `SV${year}%`,
        },
      },
      order: [["studentCode", "DESC"]],
    });

    let sequence = 1;
    if (lastStudent) {
      // Lấy 3 số cuối của mã sinh viên
      const lastSequence = parseInt(lastStudent.studentCode.slice(-3));
      sequence = lastSequence + 1;
    }

    // Format: SV2024001
    return `SV${year}${sequence.toString().padStart(3, "0")}`;
  }

  /**
   * Tự động tạo mã giảng viên theo format: GV{sequence}
   * Ví dụ: GV001, GV002
   */
  private async generateTeacherCode(): Promise<string> {
    const lastTeacher = await Teacher.findOne({
      order: [["teacherCode", "DESC"]],
    });

    let sequence = 1;
    if (lastTeacher) {
      const lastSequence = parseInt(lastTeacher.teacherCode.replace("GV", ""));
      sequence = lastSequence + 1;
    }

    // Format: GV001
    return `GV${sequence.toString().padStart(3, "0")}`;
  }

  /**
   * Tạo user mới với đầy đủ thông tin student/teacher
   * Sử dụng transaction để đảm bảo tính toàn vẹn dữ liệu
   */
  async createUser(data: CreateUserData): Promise<User> {
    const transaction = await sequelize.transaction();

    try {
      // 1. Validate dữ liệu
      await this.validateUserData(data);

      // 2. Lấy role
      const role = await Role.findOne({
        where: { name: data.roleName },
      });

      if (!role) {
        throw new Error(`Vai trò '${data.roleName}' không tồn tại`);
      }

      // 3. Hash password
      const passwordHash = await bcrypt.hash(data.password, 10);

      // 4. Tạo user
      const user = await User.create(
        {
          username: data.username,
          email: data.email,
          passwordHash,
          roleId: role.id,
          fullName: data.fullName,
          phone: data.phone,
          isActive: false, // Người dùng cần xác thực email trước khi kích hoạt
        },
        { transaction },
      );

      logger.info(`User created: ${user.email} (ID: ${user.id})`);

      // 5. Tạo student/teacher record dựa vào role
      if (data.roleName === "student") {
        await this.createStudentRecord(user.id, data, transaction);
      } else if (data.roleName === "teacher") {
        await this.createTeacherRecord(user.id, data, transaction);
      }

      // 6. Commit transaction
      await transaction.commit();

      // 7. Load lại user với đầy đủ thông tin
      const fullUser = await User.findByPk(user.id, {
        include: [
          { model: Role, as: "role" },
          { model: Student, as: "student", required: false },
          { model: Teacher, as: "teacher", required: false },
        ],
        attributes: { exclude: ["passwordHash"] },
      });

      logger.info(
        `${data.roleName} account created successfully: ${user.email}`,
      );

      return fullUser!;
    } catch (error) {
      // Rollback nếu có lỗi
      await transaction.rollback();
      logger.error("Create user error:", error);
      throw error;
    }
  }

  /**
   * Tạo student record
   */
  private async createStudentRecord(
    userId: number,
    data: CreateUserData,
    transaction: Transaction,
  ): Promise<Student> {
    // Auto-generate student code nếu không được cung cấp
    const studentCode =
      data.studentCode || (await this.generateStudentCode(data.enrollmentYear));

    // Kiểm tra trùng mã sinh viên
    const existingStudent = await Student.findOne({
      where: { studentCode },
    });

    if (existingStudent) {
      throw new Error(`Mã sinh viên '${studentCode}' đã tồn tại`);
    }

    const student = await Student.create(
      {
        userId,
        studentCode,
        dateOfBirth: data.dateOfBirth,
        gender: data.gender,
        address: data.address,
        enrollmentYear: data.enrollmentYear || new Date().getFullYear(),
        major: data.major,
      },
      { transaction },
    );

    logger.info(`Student record created: ${studentCode}`);
    return student;
  }

  /**
   * Tạo teacher record
   */
  private async createTeacherRecord(
    userId: number,
    data: CreateUserData,
    transaction: Transaction,
  ): Promise<Teacher> {
    // Auto-generate teacher code nếu không được cung cấp
    const teacherCode = data.teacherCode || (await this.generateTeacherCode());

    // Kiểm tra trùng mã giảng viên
    const existingTeacher = await Teacher.findOne({
      where: { teacherCode },
    });

    if (existingTeacher) {
      throw new Error(`Mã giảng viên '${teacherCode}' đã tồn tại`);
    }

    const teacher = await Teacher.create(
      {
        userId,
        teacherCode,
        department: data.department,
        specialization: data.specialization,
        bio: data.bio,
      },
      { transaction },
    );

    logger.info(`Teacher record created: ${teacherCode}`);
    return teacher;
  }

  /**
   * Validate dữ liệu user
   */
  private async validateUserData(data: CreateUserData): Promise<void> {
    // Kiểm tra email đã tồn tại
    const existingEmail = await User.findOne({
      where: { email: data.email },
    });

    if (existingEmail) {
      throw new Error("Email đã tồn tại trong hệ thống");
    }

    // Kiểm tra username đã tồn tại
    const existingUsername = await User.findOne({
      where: { username: data.username },
    });

    if (existingUsername) {
      throw new Error("Tên đăng nhập đã tồn tại trong hệ thống");
    }

    // Kiểm tra số điện thoại đã tồn tại (nếu có)
    if (data.phone) {
      const existingPhone = await User.findOne({
        where: { phone: data.phone },
      });

      if (existingPhone) {
        throw new Error("Số điện thoại đã tồn tại trong hệ thống");
      }

      // Validate phone number format
      const phoneRegex = /^[0-9]{10,11}$/;
      if (!phoneRegex.test(data.phone.replace(/\s/g, ""))) {
        throw new Error("Số điện thoại không hợp lệ");
      }
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(data.email)) {
      throw new Error("Định dạng email không hợp lệ");
    }

    // Validate password length
    if (data.password.length < 6) {
      throw new Error("Mật khẩu phải có ít nhất 6 ký tự");
    }
  }

  /**
   * Cập nhật thông tin user và student/teacher
   */
  async updateUser(
    userId: number,
    data: Partial<CreateUserData>,
  ): Promise<User> {
    const transaction = await sequelize.transaction();

    try {
      const user = await User.findByPk(userId, {
        include: [
          { model: Role, as: "role" },
          { model: Student, as: "student", required: false },
          { model: Teacher, as: "teacher", required: false },
        ],
      });

      if (!user) {
        throw new Error("Người dùng không tồn tại");
      }

      // Cập nhật user info
      const updateData: any = {};
      if (data.fullName) updateData.fullName = data.fullName;
      if (data.phone) updateData.phone = data.phone;
      if (data.password) {
        updateData.passwordHash = await bcrypt.hash(data.password, 10);
      }

      if (Object.keys(updateData).length > 0) {
        await user.update(updateData, { transaction });
      }

      // Cập nhật student/teacher info
      const role = await user.getRole();

      if (role.name === "student" && (user as any).student) {
        await this.updateStudentRecord(
          (user as any).student,
          data,
          transaction,
        );
      } else if (role.name === "teacher" && (user as any).teacher) {
        await this.updateTeacherRecord(
          (user as any).teacher,
          data,
          transaction,
        );
      }

      await transaction.commit();

      // Reload user
      const updatedUser = await User.findByPk(userId, {
        include: [
          { model: Role, as: "role" },
          { model: Student, as: "student", required: false },
          { model: Teacher, as: "teacher", required: false },
        ],
        attributes: { exclude: ["passwordHash"] },
      });

      return updatedUser!;
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }

  private async updateStudentRecord(
    student: Student,
    data: Partial<CreateUserData>,
    transaction: Transaction,
  ): Promise<void> {
    const updateData: any = {};
    if (data.dateOfBirth) updateData.dateOfBirth = data.dateOfBirth;
    if (data.gender) updateData.gender = data.gender;
    if (data.address) updateData.address = data.address;
    if (data.major) updateData.major = data.major;

    if (Object.keys(updateData).length > 0) {
      await student.update(updateData, { transaction });
    }
  }

  private async updateTeacherRecord(
    teacher: Teacher,
    data: Partial<CreateUserData>,
    transaction: Transaction,
  ): Promise<void> {
    const updateData: any = {};
    if (data.department) updateData.department = data.department;
    if (data.specialization) updateData.specialization = data.specialization;
    if (data.bio) updateData.bio = data.bio;

    if (Object.keys(updateData).length > 0) {
      await teacher.update(updateData, { transaction });
    }
  }

  /**
   * Lấy danh sách user với phân trang
   */
  async getUsers(options: {
    page?: number;
    limit?: number;
    roleName?: string;
    search?: string;
  }) {
    const page = options.page || 1;
    const limit = options.limit || 20;
    const offset = (page - 1) * limit;

    const where: any = {};

    // Filter by role
    if (options.roleName) {
      const role = await Role.findOne({ where: { name: options.roleName } });
      if (role) {
        where.roleId = role.id;
      }
    }

    // Search by name, email, username
    if (options.search) {
      where[Op.or] = [
        { fullName: { [Op.like]: `%${options.search}%` } },
        { email: { [Op.like]: `%${options.search}%` } },
        { username: { [Op.like]: `%${options.search}%` } },
      ];
    }

    const { count, rows } = await User.findAndCountAll({
      where,
      include: [
        { model: Role, as: "role" },
        { model: Student, as: "student", required: false },
        { model: Teacher, as: "teacher", required: false },
      ],
      attributes: { exclude: ["passwordHash"] },
      limit,
      offset,
      order: [["created_at", "DESC"]],
    });

    return {
      users: rows,
      pagination: {
        total: count,
        page,
        limit,
        totalPages: Math.ceil(count / limit),
      },
    };
  }
}

export const userService = new UserService();
