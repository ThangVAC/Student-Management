import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database';
import { Role } from './Role';
import { Student } from './Student';
import { Teacher } from './Teacher';

export class User extends Model {
  declare id: number;
  declare username: string;
  declare email: string;
  declare passwordHash: string;
  declare roleId: number;
  declare fullName: string;
  declare phone: string;
  declare avatarUrl: string;
  declare isActive: boolean;
  declare lastLogin: Date;
  
  declare getRole: () => Promise<Role>;
  declare getStudent: () => Promise<Student | null>;
  declare getTeacher: () => Promise<Teacher | null>;
}

User.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    username: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
    },
    email: {
      type: DataTypes.STRING(255),
      allowNull: false,
      unique: true,
    },
    passwordHash: {
      type: DataTypes.STRING(255),
      allowNull: false,
      field: 'password_hash',
    },
    roleId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'role_id',
    },
    fullName: {
      type: DataTypes.STRING(255),
      allowNull: false,
      field: 'full_name',
    },
    phone: {
      type: DataTypes.STRING(20),
    },
    avatarUrl: {
      type: DataTypes.STRING(500),
      field: 'avatar_url',
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
      field: 'is_active',
    },
    lastLogin: {
      type: DataTypes.DATE,
      field: 'last_login',
    },
  },
  {
    sequelize,
    tableName: 'users',
    timestamps: true,
    underscored: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  }
);

// Associations are defined in models/associations.ts
