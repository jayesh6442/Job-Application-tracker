import { Request, Response, NextFunction } from "express";
import {
  prisma,
  InterviewType,
  InterviewStatus,
  ActivityType,
} from "@repo/database";
import { AuthenticatedRequest, SuccessResponse } from "../types/index.js";
import { AppError } from "../middleware/error.js";

export const interviewController = {
  // Create new interview
  async create(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user;
      if (!user) {
        throw new AppError(401, "UNAUTHORIZED", "User not authenticated");
      }

      const { applicationId } = req.params;
      const { type, scheduledAt, duration, location, notes, interviewerName } =
        req.body;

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

      // Validate scheduled date is not in the past
      const scheduledDate = new Date(scheduledAt);
      if (scheduledDate < new Date()) {
        throw new AppError(
          400,
          "INVALID_DATE",
          "Interview cannot be scheduled in the past",
        );
      }

      const interview = await prisma.$transaction(async (tx) => {
        // Create interview
        const interview = await tx.interview.create({
          data: {
            application_id: applicationId,
            type,
            scheduled_at: scheduledDate,
            duration: duration || null,
            location: location || null,
            notes: notes || null,
            interviewer_name: interviewerName || null,
            status: "SCHEDULED",
          },
        });

        // Create activity log
        await tx.activityLog.create({
          data: {
            application_id: applicationId,
            activity_type: ActivityType.INTERVIEW_SCHEDULED,
            description: `Scheduled ${type.toLowerCase()} interview`,
          },
        });

        // Create reminder for interview (1 day before)
        const reminderDate = new Date(scheduledDate);
        reminderDate.setDate(reminderDate.getDate() - 1);
        reminderDate.setHours(9, 0, 0, 0); // 9 AM

        await tx.reminder.create({
          data: {
            user_id: user.id,
            application_id: applicationId,
            reminder_date: reminderDate,
            message: `Interview reminder: ${type} interview with ${application.company} for ${application.position}`,
            is_sent: false,
          },
        });

        return interview;
      });

      const response: SuccessResponse<typeof interview> = {
        success: true,
        data: interview,
        message: "Interview scheduled successfully",
      };

      res.status(201).json(response);
    } catch (error) {
      next(error);
    }
  },

  // Get all interviews for an application
  async getAll(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user;
      if (!user) {
        throw new AppError(401, "UNAUTHORIZED", "User not authenticated");
      }

      const { applicationId } = req.params;

      // Verify application belongs to user
      const application = await prisma.application.findFirst({
        where: {
          id: applicationId,
          user_id: user.id,
        },
      });

      if (!application) {
        throw new AppError(404, "NOT_FOUND", "Application not found");
      }

      const interviews = await prisma.interview.findMany({
        where: {
          application_id: applicationId,
        },
        orderBy: {
          scheduled_at: "asc",
        },
      });

      const response: SuccessResponse<typeof interviews> = {
        success: true,
        data: interviews,
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  },

  // Get single interview
  async getById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user;
      if (!user) {
        throw new AppError(401, "UNAUTHORIZED", "User not authenticated");
      }

      const { id } = req.params;

      const interview = await prisma.interview.findFirst({
        where: {
          id,
          application: {
            user_id: user.id,
          },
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

      if (!interview) {
        throw new AppError(404, "NOT_FOUND", "Interview not found");
      }

      const response: SuccessResponse<typeof interview> = {
        success: true,
        data: interview,
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  },

  // Update interview
  async update(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user;
      if (!user) {
        throw new AppError(401, "UNAUTHORIZED", "User not authenticated");
      }

      const { id } = req.params;
      const updateData = req.body;

      // Get current interview
      const currentInterview = await prisma.interview.findFirst({
        where: {
          id,
          application: {
            user_id: user.id,
          },
        },
      });

      if (!currentInterview) {
        throw new AppError(404, "NOT_FOUND", "Interview not found");
      }

      // Validate new scheduled date is not in the past
      if (updateData.scheduledAt) {
        const scheduledDate = new Date(updateData.scheduledAt);
        if (scheduledDate < new Date()) {
          throw new AppError(
            400,
            "INVALID_DATE",
            "Interview cannot be scheduled in the past",
          );
        }
      }

      const interview = await prisma.$transaction(async (tx) => {
        // Update interview
        const interview = await tx.interview.update({
          where: { id },
          data: {
            ...(updateData.type && { type: updateData.type }),
            ...(updateData.scheduledAt && {
              scheduled_at: new Date(updateData.scheduledAt),
            }),
            ...(updateData.duration !== undefined && {
              duration: updateData.duration,
            }),
            ...(updateData.location !== undefined && {
              location: updateData.location,
            }),
            ...(updateData.notes !== undefined && { notes: updateData.notes }),
            ...(updateData.interviewerName !== undefined && {
              interviewer_name: updateData.interviewerName,
            }),
            ...(updateData.status && { status: updateData.status }),
          },
        });

        // Create activity log if status changed to COMPLETED
        if (
          updateData.status === "COMPLETED" &&
          currentInterview.status !== "COMPLETED"
        ) {
          await tx.activityLog.create({
            data: {
              application_id: interview.application_id,
              activity_type: ActivityType.INTERVIEW_COMPLETED,
              description: `Completed ${interview.type.toLowerCase()} interview`,
            },
          });
        }

        return interview;
      });

      const response: SuccessResponse<typeof interview> = {
        success: true,
        data: interview,
        message: "Interview updated successfully",
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  },

  // Delete interview
  async delete(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user;
      if (!user) {
        throw new AppError(401, "UNAUTHORIZED", "User not authenticated");
      }

      const { id } = req.params;

      // Check interview exists and belongs to user
      const interview = await prisma.interview.findFirst({
        where: {
          id,
          application: {
            user_id: user.id,
          },
        },
      });

      if (!interview) {
        throw new AppError(404, "NOT_FOUND", "Interview not found");
      }

      await prisma.interview.delete({
        where: { id },
      });

      const response: SuccessResponse<null> = {
        success: true,
        data: null,
        message: "Interview deleted successfully",
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  },

  // Get upcoming interviews for user
  async getUpcoming(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const user = req.user;
      if (!user) {
        throw new AppError(401, "UNAUTHORIZED", "User not authenticated");
      }

      const { days = "7" } = req.query;
      const daysNum = parseInt(days as string, 10);

      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + daysNum);

      const interviews = await prisma.interview.findMany({
        where: {
          application: {
            user_id: user.id,
          },
          scheduled_at: {
            gte: new Date(),
            lte: futureDate,
          },
          status: "SCHEDULED",
        },
        include: {
          application: {
            select: {
              company: true,
              position: true,
            },
          },
        },
        orderBy: {
          scheduled_at: "asc",
        },
      });

      const response: SuccessResponse<typeof interviews> = {
        success: true,
        data: interviews,
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  },
};
