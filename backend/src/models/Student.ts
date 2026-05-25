import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database';
import { User } from './User';

export class Student extends Model {
  declare id: number;
  declare userId: number;
  declare studentCode: string;
  declare dateOfBirth: Date;
  declare gender: string;
  declare address: string;
  declare enrollmentYear: number;
  declare major: string;
  
  // Associations
  declare user?: User;
}

Student.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      unique: true,
      field: 'user_id',
    },
    studentCode: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
      field: 'student_code',
    },
    dateOfBirth: {
      type: DataTypes.DATEONLY,
      field: 'date_of_birth',
    },
    gender: {
      type: DataTypes.ENUM('male', 'female', 'other'),
    },
    address: {
      type: DataTypes.TEXT,
    },
    enrollmentYear: {
      type: DataTypes.INTEGER,
      field: 'enrollment_year',
    },
    major: {
      type: DataTypes.STRING(255),
    },
  },
  {
    sequelize,
    tableName: 'students',
    timestamps: true,
    underscored: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  }
);

// Associations are defined in models/associations.ts
