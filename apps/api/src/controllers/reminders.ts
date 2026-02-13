import { Request, Response, NextFunction } from "express";
import { prisma, ActivityType } from "@repo/database";
import { AuthenticatedRequest, SuccessResponse } from "../types/index.js";
import { AppError } from "../middleware/error.js";

export const reminderController = {
  // Create new reminder
  async create(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user;
      if (!user) {
        throw new AppError(401, "UNAUTHORIZED", "User not authenticated");
      }

      const { applicationId } = req.params;
      const { reminderDate, message } = req.body;

      // Verify application exists and belongs to user
      const application = await prisma.application.findFirst({
        where: {
          id: applicationId,
          user_id: user.id,
        },
      });

      if (!application) {
        throw new AppError(404, "NOT_FOUND", "Application not found");
      }

      // Validate reminder date is in the future
      const reminderDateTime = new Date(reminderDate);
      if (reminderDateTime < new Date()) {
        throw new AppError(
          400,
          "INVALID_DATE",
          "Reminder date must be in the future",
        );
      }

      const reminder = await prisma.$transaction(async (tx) => {
        // Create reminder
        const reminder = await tx.reminder.create({
          data: {
            user_id: user.id,
            application_id: applicationId,
            reminder_date: reminderDateTime,
            message,
            is_sent: false,
          },
        });

        // Create activity log
        await tx.activityLog.create({
          data: {
            application_id: applicationId,
            activity_type: ActivityType.REMINDER_CREATED,
            description: `Created reminder: ${message.substring(0, 50)}`,
          },
        });

        return reminder;
      });

      const response: SuccessResponse<typeof reminder> = {
        success: true,
        data: reminder,
        message: "Reminder created successfully",
      };

      res.status(201).json(response);
    } catch (error) {
      next(error);
    }
  },

  // Get all reminders for user
  async getAll(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user;
      if (!user) {
        throw new AppError(401, "UNAUTHORIZED", "User not authenticated");
      }

      const { status, applicationId } = req.query;

      const where: any = {
        user_id: user.id,
      };

      if (status === "pending") {
        where.is_sent = false;
      } else if (status === "sent") {
        where.is_sent = true;
      }

      if (applicationId && typeof applicationId === "string") {
        where.application_id = applicationId;
      }

      const reminders = await prisma.reminder.findMany({
        where,
        include: {
          application: {
            select: {
              company: true,
              position: true,
            },
          },
        },
        orderBy: {
          reminder_date: "asc",
        },
      });

      const response: SuccessResponse<typeof reminders> = {
        success: true,
        data: reminders,
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  },

  // Get single reminder
  async getById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user;
      if (!user) {
        throw new AppError(401, "UNAUTHORIZED", "User not authenticated");
      }

      const { id } = req.params;

      const reminder = await prisma.reminder.findFirst({
        where: {
          id,
          user_id: user.id,
        },
        include: {
          application: {
            select: {
              company: true,
              position: true,
            },
          },
        },
      });

      if (!reminder) {
        throw new AppError(404, "NOT_FOUND", "Reminder not found");
      }

      const response: SuccessResponse<typeof reminder> = {
        success: true,
        data: reminder,
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  },

  // Update reminder
  async update(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user;
      if (!user) {
        throw new AppError(401, "UNAUTHORIZED", "User not authenticated");
      }

      const { id } = req.params;
      const { reminderDate, message, isSent } = req.body;

      // Check reminder exists and belongs to user
      const reminder = await prisma.reminder.findFirst({
        where: {
          id,
          user_id: user.id,
        },
      });

      if (!reminder) {
        throw new AppError(404, "NOT_FOUND", "Reminder not found");
      }

      // Validate new date is in future
      if (reminderDate) {
        const newDate = new Date(reminderDate);
        if (newDate < new Date()) {
          throw new AppError(
            400,
            "INVALID_DATE",
            "Reminder date must be in the future",
          );
        }
      }

      const updatedReminder = await prisma.reminder.update({
        where: { id },
        data: {
          ...(reminderDate && { reminder_date: new Date(reminderDate) }),
          ...(message !== undefined && { message }),
          ...(isSent !== undefined && { is_sent: isSent }),
        },
      });

      const response: SuccessResponse<typeof updatedReminder> = {
        success: true,
        data: updatedReminder,
        message: "Reminder updated successfully",
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  },

  // Delete reminder
  async delete(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user;
      if (!user) {
        throw new AppError(401, "UNAUTHORIZED", "User not authenticated");
      }

      const { id } = req.params;

      // Check reminder exists and belongs to user
      const reminder = await prisma.reminder.findFirst({
        where: {
          id,
          user_id: user.id,
        },
      });

      if (!reminder) {
        throw new AppError(404, "NOT_FOUND", "Reminder not found");
      }

      await prisma.reminder.delete({
        where: { id },
      });

      const response: SuccessResponse<null> = {
        success: true,
        data: null,
        message: "Reminder deleted successfully",
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  },

  // Get pending reminders count
  async getPendingCount(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const user = req.user;
      if (!user) {
        throw new AppError(401, "UNAUTHORIZED", "User not authenticated");
      }

      const count = await prisma.reminder.count({
        where: {
          user_id: user.id,
          is_sent: false,
          reminder_date: {
            gte: new Date(),
          },
        },
      });

      const response: SuccessResponse<{ count: number }> = {
        success: true,
        data: { count },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  },
};
