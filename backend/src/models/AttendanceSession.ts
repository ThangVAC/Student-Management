import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database';
import { Class } from './Class';
import { Teacher } from './Teacher';
import type { AttendanceRecord } from './AttendanceRecord';

export class AttendanceSession extends Model {
  declare id: number;
  declare classId: number;
  declare sessionDate: Date;
  declare sessionTime: string;
  declare sessionName: string;
  declare teacherId: number;
  declare groupPhotoPath: string;
  declare totalStudents: number;
  declare presentCount: number;
  declare absentCount: number;
  declare status: string;
  declare notes: string;
  declare records?: AttendanceRecord[];
}

AttendanceSession.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    classId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'class_id',
    },
    sessionDate: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      field: 'session_date',
    },
    sessionTime: {
      type: DataTypes.TIME,
      allowNull: false,
      field: 'session_time',
    },
    sessionName: {
      type: DataTypes.STRING(255),
      field: 'session_name',
    },
    teacherId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'teacher_id',
    },
    groupPhotoPath: {
      type: DataTypes.STRING(500),
      field: 'group_photo_path',
    },
    totalStudents: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      field: 'total_students',
    },
    presentCount: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      field: 'present_count',
    },
    absentCount: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      field: 'absent_count',
    },
    status: {
      type: DataTypes.ENUM('pending', 'processing', 'completed', 'failed'),
      defaultValue: 'pending',
    },
    notes: {
      type: DataTypes.TEXT,
    },
  },
  {
    sequelize,
    tableName: 'attendance_sessions',
    timestamps: true,
  }
);

AttendanceSession.belongsTo(Class, { foreignKey: 'classId', as: 'class' });
AttendanceSession.belongsTo(Teacher, { foreignKey: 'teacherId', as: 'teacher' });
