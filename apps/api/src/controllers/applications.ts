import { Request, Response, NextFunction } from "express";
import {
  prisma,
  ApplicationStatus,
  ActivityType,
  Prisma,
} from "@repo/database";
import { AuthenticatedRequest, SuccessResponse } from "../types/index.js";
import { AppError } from "../middleware/error.js";

// Valid status transitions
const validStatusTransitions: Record<ApplicationStatus, ApplicationStatus[]> = {
  APPLIED: [
    "PHONE_SCREEN",
    "INTERVIEW",
    "TECHNICAL",
    "OFFER",
    "REJECTED",
    "WITHDRAWN",
  ],
  PHONE_SCREEN: ["INTERVIEW", "TECHNICAL", "OFFER", "REJECTED", "WITHDRAWN"],
  INTERVIEW: ["TECHNICAL", "OFFER", "REJECTED", "WITHDRAWN"],
  TECHNICAL: ["OFFER", "REJECTED", "WITHDRAWN", "INTERVIEW"],
  OFFER: ["ACCEPTED", "REJECTED", "WITHDRAWN"],
  REJECTED: [], // Terminal state
  WITHDRAWN: [], // Terminal state
  ACCEPTED: [], // Terminal state
};

export const applicationController = {
  // Create new application
  async create(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user;
      if (!user) {
        throw new AppError(401, "UNAUTHORIZED", "User not authenticated");
      }

      const {
        company,
        position,
        location,
        jobUrl,
        status,
        appliedDate,
        notes,
        salaryRange,
      } = req.body;

      const application = await prisma.$transaction(async (tx) => {
        // Create application
        const app = await tx.application.create({
          data: {
            user_id: user.id,
            company,
            position,
            location: location || null,
            job_url: jobUrl || null,
            status: status || "APPLIED",
            applied_date: appliedDate ? new Date(appliedDate) : new Date(),
            notes: notes || null,
            salary_range: salaryRange || null,
          },
        });

        // Create activity log
        await tx.activityLog.create({
          data: {
            application_id: app.id,
            activity_type: ActivityType.STATUS_CHANGE,
            description: `Application created with status: ${app.status}`,
          },
        });

        return app;
      });

      const response: SuccessResponse<typeof application> = {
        success: true,
        data: application,
        message: "Application created successfully",
      };

      res.status(201).json(response);
    } catch (error) {
      next(error);
    }
  },

  // Get all applications with filtering, pagination, and sorting
  async getAll(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user;
      if (!user) {
        throw new AppError(401, "UNAUTHORIZED", "User not authenticated");
      }

      // Parse query parameters
      const {
        status,
        search,
        fromDate,
        toDate,
        sortBy = "applied_date",
        sortOrder = "desc",
        page = "1",
        limit = "20",
      } = req.query;

      const pageNum = Math.max(1, parseInt(page as string, 10));
      const limitNum = Math.min(
        100,
        Math.max(1, parseInt(limit as string, 10)),
      );
      const skip = (pageNum - 1) * limitNum;

      // Build where clause
      const where: Prisma.ApplicationWhereInput = {
        user_id: user.id,
      };

      // Filter by status
      if (status && typeof status === "string") {
        const statuses = status.split(",") as ApplicationStatus[];
        where.status = { in: statuses };
      }

      // Filter by date range
      if (fromDate || toDate) {
        where.applied_date = {};
        if (fromDate && typeof fromDate === "string") {
          where.applied_date.gte = new Date(fromDate);
        }
        if (toDate && typeof toDate === "string") {
          where.applied_date.lte = new Date(toDate);
        }
      }

      // Search by company or position
      if (search && typeof search === "string") {
        where.OR = [
          { company: { contains: search, mode: "insensitive" } },
          { position: { contains: search, mode: "insensitive" } },
        ];
      }

      // Build orderBy
      const orderBy: Prisma.ApplicationOrderByWithRelationInput = {};
      const validSortFields = [
        "applied_date",
        "company",
        "position",
        "status",
        "created_at",
        "updated_at",
      ];
      const sortField = validSortFields.includes(sortBy as string)
        ? sortBy
        : "applied_date";
      orderBy[sortField as keyof Prisma.ApplicationOrderByWithRelationInput] =
        sortOrder === "asc" ? "asc" : "desc";

      // Get total count for pagination
      const total = await prisma.application.count({ where });

      // Get applications
      const applications = await prisma.application.findMany({
        where,
        orderBy,
        skip,
        take: limitNum,
        include: {
          _count: {
            select: {
              interviews: true,
              contacts: true,
              documents: true,
            },
          },
        },
      });

      // Calculate days since applied
      const applicationsWithMetadata = applications.map((app) => ({
        ...app,
        daysSinceApplied: Math.floor(
          (Date.now() - new Date(app.applied_date).getTime()) /
            (1000 * 60 * 60 * 24),
        ),
      }));

      const response: SuccessResponse<{
        applications: typeof applicationsWithMetadata;
        pagination: {
          page: number;
          limit: number;
          total: number;
          totalPages: number;
          hasMore: boolean;
        };
      }> = {
        success: true,
        data: {
          applications: applicationsWithMetadata,
          pagination: {
            page: pageNum,
            limit: limitNum,
            total,
            totalPages: Math.ceil(total / limitNum),
            hasMore: pageNum * limitNum < total,
          },
        },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  },

  // Get single application by ID
  async getById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user;
      if (!user) {
        throw new AppError(401, "UNAUTHORIZED", "User not authenticated");
      }

      const { id } = req.params;

      const application = await prisma.application.findFirst({
        where: {
          id,
          user_id: user.id,
        },
        include: {
          interviews: {
            orderBy: { scheduled_at: "asc" },
          },
          contacts: {
            orderBy: { created_at: "desc" },
          },
          documents: {
            orderBy: { created_at: "desc" },
          },
          activityLogs: {
            orderBy: { created_at: "desc" },
            take: 50,
          },
          reminders: {
            where: {
              is_sent: false,
            },
            orderBy: { reminder_date: "asc" },
          },
        },
      });

      if (!application) {
        throw new AppError(404, "NOT_FOUND", "Application not found");
      }

      // Calculate days since applied
      const applicationWithMetadata = {
        ...application,
        daysSinceApplied: Math.floor(
          (Date.now() - new Date(application.applied_date).getTime()) /
            (1000 * 60 * 60 * 24),
        ),
      };

      const response: SuccessResponse<typeof applicationWithMetadata> = {
        success: true,
        data: applicationWithMetadata,
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  },

  // Update application
  async update(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user;
      if (!user) {
        throw new AppError(401, "UNAUTHORIZED", "User not authenticated");
      }

      const { id } = req.params;
      const updateData = req.body;

      // Get current application
      const currentApp = await prisma.application.findFirst({
        where: {
          id,
          user_id: user.id,
        },
      });

      if (!currentApp) {
        throw new AppError(404, "NOT_FOUND", "Application not found");
      }

      // Validate status transition
      if (updateData.status && updateData.status !== currentApp.status) {
        const allowedTransitions = validStatusTransitions[currentApp.status];
        if (!allowedTransitions.includes(updateData.status)) {
          throw new AppError(
            400,
            "INVALID_STATUS_TRANSITION",
            `Cannot transition from ${currentApp.status} to ${updateData.status}`,
          );
        }
      }

      const application = await prisma.$transaction(async (tx) => {
        // Update application
        const app = await tx.application.update({
          where: { id },
          data: {
            ...(updateData.company !== undefined && {
              company: updateData.company,
            }),
            ...(updateData.position !== undefined && {
              position: updateData.position,
            }),
            ...(updateData.location !== undefined && {
              location: updateData.location,
            }),
            ...(updateData.jobUrl !== undefined && {
              job_url: updateData.jobUrl,
            }),
            ...(updateData.status !== undefined && {
              status: updateData.status,
            }),
            ...(updateData.appliedDate !== undefined && {
              applied_date: new Date(updateData.appliedDate),
            }),
            ...(updateData.notes !== undefined && { notes: updateData.notes }),
            ...(updateData.salaryRange !== undefined && {
              salary_range: updateData.salaryRange,
            }),
          },
        });

        // Create activity logs for changes
        const activityLogs: Prisma.ActivityLogCreateManyInput[] = [];

        if (updateData.status && updateData.status !== currentApp.status) {
          activityLogs.push({
            application_id: app.id,
            activity_type: ActivityType.STATUS_CHANGE,
            description: `Status changed from ${currentApp.status} to ${updateData.status}`,
          });
        }

        if (updateData.notes && updateData.notes !== currentApp.notes) {
          activityLogs.push({
            application_id: app.id,
            activity_type: ActivityType.NOTE_ADDED,
            description: "Notes updated",
          });
        }

        if (activityLogs.length > 0) {
          await tx.activityLog.createMany({
            data: activityLogs,
          });
        }

        return app;
      });

      const response: SuccessResponse<typeof application> = {
        success: true,
        data: application,
        message: "Application updated successfully",
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  },

  // Delete application
  async delete(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user;
      if (!user) {
        throw new AppError(401, "UNAUTHORIZED", "User not authenticated");
      }

      const { id } = req.params;

      // Check if application exists and belongs to user
      const application = await prisma.application.findFirst({
        where: {
          id,
          user_id: user.id,
        },
      });

      if (!application) {
        throw new AppError(404, "NOT_FOUND", "Application not found");
      }

      // Delete application (cascade will handle related records)
      await prisma.application.delete({
        where: { id },
      });

      const response: SuccessResponse<null> = {
        success: true,
        data: null,
        message: "Application deleted successfully",
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  },

  // Get application statistics
  async getStats(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user;
      if (!user) {
        throw new AppError(401, "UNAUTHORIZED", "User not authenticated");
      }

      // Parse date range
      const { fromDate, toDate } = req.query;
      const dateFilter: Prisma.ApplicationWhereInput = { user_id: user.id };

      if (fromDate || toDate) {
        dateFilter.applied_date = {};
        if (fromDate && typeof fromDate === "string") {
          dateFilter.applied_date.gte = new Date(fromDate);
        }
        if (toDate && typeof toDate === "string") {
          dateFilter.applied_date.lte = new Date(toDate);
        }
      }

      // Get total counts
      const totalApplications = await prisma.application.count({
        where: dateFilter,
      });

      // Get counts by status
      const statusCounts = await prisma.application.groupBy({
        by: ["status"],
        where: dateFilter,
        _count: { status: true },
      });

      // Get recent activity (last 30 days)
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const recentApplications = await prisma.application.count({
        where: {
          user_id: user.id,
          created_at: { gte: thirtyDaysAgo },
        },
      });

      // Get upcoming interviews
      const upcomingInterviews = await prisma.interview.count({
        where: {
          application: { user_id: user.id },
          scheduled_at: { gte: new Date() },
          status: "SCHEDULED",
        },
      });

      // Get active reminders
      const activeReminders = await prisma.reminder.count({
        where: {
          user_id: user.id,
          is_sent: false,
          reminder_date: { gte: new Date() },
        },
      });

      // Calculate response rate (applications with responses / total applications)
      const respondedApplications = await prisma.application.count({
        where: {
          ...dateFilter,
          status: {
            in: ["PHONE_SCREEN", "INTERVIEW", "TECHNICAL", "OFFER", "REJECTED"],
          },
        },
      });

      const responseRate =
        totalApplications > 0
          ? Math.round((respondedApplications / totalApplications) * 100)
          : 0;

      // Format status counts
      const statusBreakdown = statusCounts.reduce(
        (acc, item) => {
          acc[item.status] = item._count.status;
          return acc;
        },
        {} as Record<string, number>,
      );

      const response: SuccessResponse<{
        total: number;
        recentApplications: number;
        upcomingInterviews: number;
        activeReminders: number;
        responseRate: number;
        statusBreakdown: Record<string, number>;
      }> = {
        success: true,
        data: {
          total: totalApplications,
          recentApplications,
          upcomingInterviews,
          activeReminders,
          responseRate,
          statusBreakdown,
        },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  },
};
