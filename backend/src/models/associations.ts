import { User } from "./User";
import { Role } from "./Role";
import { Student } from "./Student";
import { Teacher } from "./Teacher";
import { Class } from "./Class";
import { ClassStudent } from "./ClassStudent";
import { EmailVerification } from "./EmailVerification";
import { ForgotPassword } from "./ForgotPassword";

/**
 * Define all model associations
 * This file should be imported after all models are loaded
 */
export function setupAssociations() {
  // User associations
  User.belongsTo(Role, { foreignKey: "roleId", as: "role" });
  User.hasOne(Student, { foreignKey: "userId", as: "student" });
  User.hasOne(Teacher, { foreignKey: "userId", as: "teacher" });
  User.hasMany(EmailVerification, {
    foreignKey: "userId",
    as: "emailVerifications",
  });
  User.hasMany(ForgotPassword, {
    foreignKey: "userId",
    as: "forgotPasswords",
  });

  // EmailVerification associations
  EmailVerification.belongsTo(User, { foreignKey: "userId", as: "user" });

  // ForgotPassword associations
  ForgotPassword.belongsTo(User, { foreignKey: "userId", as: "user" });

  // Student associations
  Student.belongsTo(User, { foreignKey: "userId", as: "user" });
  Student.belongsToMany(Class, {
    through: ClassStudent,
    foreignKey: "studentId",
    as: "enrolledClasses", // Changed from 'classes' to avoid conflict
  });

  // Teacher associations
  Teacher.belongsTo(User, { foreignKey: "userId", as: "user" });
  Teacher.hasMany(Class, { foreignKey: "teacherId", as: "teachingClasses" }); // Changed from 'classes'

  // Class associations
  Class.belongsTo(Teacher, { foreignKey: "teacherId", as: "teacher" });
  Class.belongsToMany(Student, {
    through: ClassStudent,
    foreignKey: "classId",
    as: "students",
  });

  // ClassStudent associations (for enrollment queries)
  ClassStudent.belongsTo(Class, { foreignKey: "classId", as: "class" });
  ClassStudent.belongsTo(Student, { foreignKey: "studentId", as: "student" });

  // Role associations
  Role.hasMany(User, { foreignKey: "roleId", as: "users" });
}
