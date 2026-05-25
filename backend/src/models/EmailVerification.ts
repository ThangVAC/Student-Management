import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database";

export class EmailVerification extends Model {
  public id!: number;
  public userId!: number;
  public email!: string;
  public token!: string;
  public expiresAt!: Date;
  public verifiedAt!: Date | null;
  public readonly createdAt!: Date;
}

EmailVerification.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "users",
        key: "id",
      },
    },
    email: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    token: {
      type: DataTypes.STRING(255),
      allowNull: false,
      unique: true,
    },
    expiresAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    verifiedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    sequelize,
    tableName: "email_verifications",
    timestamps: true,
    createdAt: "createdAt",
    updatedAt: false,
  },
);
