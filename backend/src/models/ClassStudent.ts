import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database';

export class ClassStudent extends Model {
  declare id: number;
  declare classId: number;
  declare studentId: number;
  declare enrolledAt: Date;
  declare status: string;
}

ClassStudent.init(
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
    studentId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'student_id',
    },
    enrolledAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      field: 'enrolled_at',
    },
    status: {
      type: DataTypes.ENUM('pending', 'active', 'rejected', 'dropped', 'completed'),
      defaultValue: 'pending',
    },
  },
  {
    sequelize,
    tableName: 'class_students',
    timestamps: false,
  }
);
