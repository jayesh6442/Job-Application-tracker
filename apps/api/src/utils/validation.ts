import { z } from "zod";

// Auth validation schemas
export const registerSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(100, "Password is too long")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[a-z]/, "Password must contain at least one lowercase letter")
    .regex(/[0-9]/, "Password must contain at least one number"),
  name: z
    .string()
    .min(2, "Name must be at least 2 characters")
    .max(100)
    .optional(),
});

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, "Refresh token is required"),
});

export const updateProfileSchema = z.object({
  name: z
    .string()
    .min(2, "Name must be at least 2 characters")
    .max(100)
    .optional(),
  email: z.string().email("Invalid email address").optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(100, "Password is too long")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[a-z]/, "Password must contain at least one lowercase letter")
    .regex(/[0-9]/, "Password must contain at least one number"),
});

// Application validation schemas
export const createApplicationSchema = z.object({
  company: z.string().min(1, "Company name is required").max(200),
  position: z.string().min(1, "Position is required").max(200),
  location: z.string().max(200).optional(),
  jobUrl: z.string().url("Invalid URL").optional().or(z.literal("")),
  status: z
    .enum([
      "APPLIED",
      "PHONE_SCREEN",
      "INTERVIEW",
      "TECHNICAL",
      "OFFER",
      "REJECTED",
      "WITHDRAWN",
      "ACCEPTED",
    ])
    .default("APPLIED"),
  appliedDate: z.string().datetime().optional(),
  notes: z.string().max(5000).optional(),
  salaryRange: z.string().max(100).optional(),
});

export const updateApplicationSchema = createApplicationSchema.partial();

// Interview validation schemas
export const createInterviewSchema = z.object({
  type: z.enum(["PHONE", "VIDEO", "ONSITE", "TECHNICAL", "FINAL"]),
  scheduledAt: z.string(),
  duration: z.number().int().min(5).max(480).optional(),
  location: z.string().max(500).optional(),
  notes: z.string().max(5000).optional(),
  interviewerName: z.string().max(200).optional(),
});

export const updateInterviewSchema = z.object({
  type: z.enum(["PHONE", "VIDEO", "ONSITE", "TECHNICAL", "FINAL"]).optional(),
  scheduledAt: z.string().datetime().optional(),
  duration: z.number().int().min(5).max(480).optional(),
  location: z.string().max(500).optional(),
  notes: z.string().max(5000).optional(),
  interviewerName: z.string().max(200).optional(),
  status: z
    .enum(["SCHEDULED", "COMPLETED", "CANCELLED", "RESCHEDULED"])
    .optional(),
});

// Contact validation schemas
export const createContactSchema = z.object({
  name: z.string().min(1, "Name is required").max(200),
  email: z.string().email("Invalid email").optional().or(z.literal("")),
  phone: z.string().max(50).optional(),
  role: z.string().max(100).optional(),
  notes: z.string().max(5000).optional(),
});

export const updateContactSchema = createContactSchema.partial();

// Reminder validation schemas
export const createReminderSchema = z.object({
  reminderDate: z.string(),
  message: z.string().min(1, "Message is required").max(1000),
});

export const updateReminderSchema = z.object({
  reminderDate: z.string().datetime().optional(),
  message: z.string().max(1000).optional(),
  isSent: z.boolean().optional(),
});

// Type exports
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type CreateApplicationInput = z.infer<typeof createApplicationSchema>;
export type UpdateApplicationInput = z.infer<typeof updateApplicationSchema>;
export type CreateInterviewInput = z.infer<typeof createInterviewSchema>;
export type UpdateInterviewInput = z.infer<typeof updateInterviewSchema>;
export type CreateContactInput = z.infer<typeof createContactSchema>;
export type UpdateContactInput = z.infer<typeof updateContactSchema>;
export type CreateReminderInput = z.infer<typeof createReminderSchema>;
export type UpdateReminderInput = z.infer<typeof updateReminderSchema>;

// Email account validation schemas
export const updateEmailAccountSchema = z.object({
  isActive: z.boolean(),
});

export const processParsedEmailSchema = z.object({
  action: z.enum(["create", "ignore"]),
  applicationData: z
    .object({
      company: z.string(),
      position: z.string(),
      location: z.string().optional(),
      status: z.string().optional(),
      notes: z.string().optional(),
    })
    .optional(),
});

// Type exports for email
export type UpdateEmailAccountInput = z.infer<typeof updateEmailAccountSchema>;
export type ProcessParsedEmailInput = z.infer<typeof processParsedEmailSchema>;
