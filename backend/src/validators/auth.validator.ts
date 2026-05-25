import Joi from "joi";

export const loginSchema = Joi.object({
  // Accept either an email or a username (usernameOrEmail). Require at least one.
  email: Joi.string().email().optional(),
  usernameOrEmail: Joi.string().min(3).optional(),
  password: Joi.string().min(6).required(),
}).or("email", "usernameOrEmail");

export const registerSchema = Joi.object({
  username: Joi.string().min(3).max(100).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
  fullName: Joi.string().required(),
  phone: Joi.string().optional(),
  roleName: Joi.string()
    .valid("admin", "teacher", "student")
    .default("student"),
});

export const sendOtpSchema = Joi.object({
  email: Joi.string().email().required(),
});

export const resendVerificationSchema = Joi.object({
  email: Joi.string().email().required(),
});

export const verifyEmailTokenSchema = Joi.object({
  token: Joi.string().required(),
});

export const forgotPasswordSchema = Joi.object({
  email: Joi.string().email().required(),
});

export const verifyResetTokenSchema = Joi.object({
  token: Joi.string().required(),
});

export const resetPasswordSchema = Joi.object({
  token: Joi.string().required(),
  newPassword: Joi.string().min(6).required(),
});
