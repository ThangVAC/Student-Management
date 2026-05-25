import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database';
import { User } from './User';

export class Teacher extends Model {
  declare id: number;
  declare userId: number;
  declare teacherCode: string;
  declare department: string;
  declare specialization: string;
  declare bio: string;
  
  // Associations
  declare user?: User;
}

Teacher.init(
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
    teacherCode: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
      field: 'teacher_code',
    },
    department: {
      type: DataTypes.STRING(255),
    },
    specialization: {
      type: DataTypes.STRING(255),
    },
    bio: {
      type: DataTypes.TEXT,
    },
  },
  {
    sequelize,
    tableName: 'teachers',
    timestamps: true,
    underscored: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  }
);

// Associations are defined in models/associations.ts
