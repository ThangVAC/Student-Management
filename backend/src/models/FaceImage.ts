import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database';
import { Student } from './Student';

export class FaceImage extends Model {
  declare id: number;
  declare studentId: number;
  declare imagePath: string;
  declare embeddingVector: string;
  declare isVerified: boolean;
  declare qualityScore: number;
  declare uploadedAt: Date;
}

FaceImage.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    studentId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'student_id',
    },
    imagePath: {
      type: DataTypes.STRING(500),
      allowNull: false,
      field: 'image_path',
    },
    embeddingVector: {
      type: DataTypes.JSON,
      field: 'embedding_vector',
    },
    isVerified: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      field: 'is_verified',
    },
    qualityScore: {
      type: DataTypes.DECIMAL(5, 2),
      field: 'quality_score',
    },
    uploadedAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      field: 'uploaded_at',
    },
  },
  {
    sequelize,
    tableName: 'face_images',
    timestamps: false,
  }
);

FaceImage.belongsTo(Student, { foreignKey: 'studentId', as: 'student' });
Student.hasMany(FaceImage, { foreignKey: 'studentId', as: 'faceImages' });
