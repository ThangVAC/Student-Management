import Joi from 'joi';

export const createClassSchema = Joi.object({
  classCode: Joi.string()
    .required()
    .pattern(/^[a-zA-Z0-9.]+$/)
    .messages({
      'string.empty': 'Mã lớp không được để trống',
      'any.required': 'Mã lớp là bắt buộc',
      'string.pattern.base': 'Mã lớp chỉ được chứa chữ cái, số và dấu chấm (không có ký tự đặc biệt khác)'
    }),
  className: Joi.string()
    .required()
    .pattern(/^[\p{L}\p{N}\s]+$/u)
    .messages({
      'string.empty': 'Tên lớp không được để trống',
      'any.required': 'Tên lớp là bắt buộc',
      'string.pattern.base': 'Tên lớp chỉ được chứa chữ cái, số và khoảng trắng (không có ký tự đặc biệt)'
    }),
  subject: Joi.string().required(),
  teacherId: Joi.number().required(),
  semester: Joi.string().optional(),
  academicYear: Joi.string().optional(),
  schedule: Joi.string().optional(),
  room: Joi.string().optional(),
  maxStudents: Joi.number().optional(),
  description: Joi.string().optional(),
});

export const updateClassSchema = Joi.object({
  className: Joi.string()
    .optional()
    .pattern(/^[\p{L}\p{N}\s]+$/u)
    .messages({
      'string.pattern.base': 'Tên lớp chỉ được chứa chữ cái, số và khoảng trắng (không có ký tự đặc biệt)'
    }),
  subject: Joi.string().optional(),
  teacherId: Joi.number().optional(),
  semester: Joi.string().optional(),
  academicYear: Joi.string().optional(),
  schedule: Joi.string().optional(),
  room: Joi.string().optional(),
  maxStudents: Joi.number().optional(),
  description: Joi.string().optional(),
  isActive: Joi.boolean().optional(),
});
