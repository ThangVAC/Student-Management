import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database';
import { Teacher } from './Teacher';
import { Student } from './Student';

export class Class extends Model {
  declare id: number;
  declare classCode: string;
  declare className: string;
  declare subject: string;
  declare teacherId: number;
  declare semester: string;
  declare academicYear: string;
  declare schedule: string;
  declare room: string;
  declare maxStudents: number;
  declare description: string;
  declare isActive: boolean;
  
  // Associations
  declare teacher?: Teacher;
  declare students?: Student[];
  
  declare countStudents: () => Promise<number>;
}

Class.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    classCode: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
      field: 'class_code',
    },
    className: {
      type: DataTypes.STRING(255),
      allowNull: false,
      field: 'class_name',
    },
    subject: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    teacherId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'teacher_id',
    },
    semester: {
      type: DataTypes.STRING(50),
    },
    academicYear: {
      type: DataTypes.STRING(50),
      field: 'academic_year',
    },
    schedule: {
      type: DataTypes.STRING(500),
    },
    room: {
      type: DataTypes.STRING(100),
    },
    maxStudents: {
      type: DataTypes.INTEGER,
      defaultValue: 50,
      field: 'max_students',
    },
    description: {
      type: DataTypes.TEXT,
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
      field: 'is_active',
    },
  },
  {
    sequelize,
    tableName: 'classes',
    timestamps: true,
    underscored: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  }
);

// Associations are defined in models/associations.ts
