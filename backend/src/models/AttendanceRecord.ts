import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database';
import { AttendanceSession } from './AttendanceSession';
import { Student } from './Student';

export class AttendanceRecord extends Model {
  declare id: number;
  declare sessionId: number;
  declare studentId: number;
  declare status: string;
  declare confidenceScore: number;
  declare detectedFacePath: string;
  declare checkInTime: Date;
  declare checkOutTime: Date;
  declare checkOutConfidenceScore: number;
  declare durationMinutes: number;
  declare notes: string;
}

AttendanceRecord.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    sessionId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'session_id',
    },
    studentId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'student_id',
    },
    status: {
      type: DataTypes.ENUM('present', 'absent', 'late', 'excused', 'left_early'),
      defaultValue: 'absent',
    },
    confidenceScore: {
      type: DataTypes.DECIMAL(5, 4),
      field: 'confidence_score',
    },
    detectedFacePath: {
      type: DataTypes.STRING(500),
      field: 'detected_face_path',
    },
    checkInTime: {
      type: DataTypes.DATE,
      field: 'check_in_time',
    },
    checkOutTime: {
      type: DataTypes.DATE,
      field: 'check_out_time',
    },
    checkOutConfidenceScore: {
      type: DataTypes.DECIMAL(5, 4),
      field: 'check_out_confidence_score',
    },
    durationMinutes: {
      type: DataTypes.INTEGER,
      field: 'duration_minutes',
    },
    notes: {
      type: DataTypes.TEXT,
    },
  },
  {
    sequelize,
    tableName: 'attendance_records',
    timestamps: true,
  }
);

AttendanceRecord.belongsTo(AttendanceSession, { foreignKey: 'sessionId', as: 'session' });
AttendanceRecord.belongsTo(Student, { foreignKey: 'studentId', as: 'student' });
AttendanceSession.hasMany(AttendanceRecord, { foreignKey: 'sessionId', as: 'records' });
