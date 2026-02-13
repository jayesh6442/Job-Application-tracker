import { Request, Response, NextFunction } from "express";
import {
  prisma,
  ParsingStatus,
  ActivityType,
  ApplicationStatus,
} from "@repo/database";
import { AuthenticatedRequest, SuccessResponse } from "../types/index.js";
import { AppError } from "../middleware/error.js";

// Generate unique forwarding address
function generateForwardingAddress(userId: string): string {
  const uniqueId = Math.random().toString(36).substring(2, 10);
  return `jobs+${userId.substring(0, 8)}_${uniqueId}@jobtracker.com`;
}

export const emailAccountController = {
  // Create email account with forwarding address
  async create(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user;
      if (!user) {
        throw new AppError(401, "UNAUTHORIZED", "User not authenticated");
      }

      // Check if user already has an email account
      const existingAccount = await prisma.emailAccount.findFirst({
        where: { user_id: user.id },
      });

      if (existingAccount) {
        throw new AppError(
          409,
          "ACCOUNT_EXISTS",
          "Email account already exists for this user",
        );
      }

      const forwardingAddress = generateForwardingAddress(user.id);

      const emailAccount = await prisma.emailAccount.create({
        data: {
          user_id: user.id,
          email: user.email,
          forwarding_address: forwardingAddress,
          is_active: true,
        },
      });

      const response: SuccessResponse<typeof emailAccount> = {
        success: true,
        data: emailAccount,
        message: "Email account created successfully",
      };

      res.status(201).json(response);
    } catch (error) {
      next(error);
    }
  },

  // Get user's email account
  async getMyAccount(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const user = req.user;
      if (!user) {
        throw new AppError(401, "UNAUTHORIZED", "User not authenticated");
      }

      const emailAccount = await prisma.emailAccount.findFirst({
        where: { user_id: user.id },
      });

      if (!emailAccount) {
        throw new AppError(404, "NOT_FOUND", "Email account not found");
      }

      const response: SuccessResponse<typeof emailAccount> = {
        success: true,
        data: emailAccount,
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  },

  // Update email account status
  async updateStatus(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const user = req.user;
      if (!user) {
        throw new AppError(401, "UNAUTHORIZED", "User not authenticated");
      }

      const { isActive } = req.body;

      const emailAccount = await prisma.emailAccount.findFirst({
        where: { user_id: user.id },
      });

      if (!emailAccount) {
        throw new AppError(404, "NOT_FOUND", "Email account not found");
      }

      const updated = await prisma.emailAccount.update({
        where: { id: emailAccount.id },
        data: { is_active: isActive },
      });

      const response: SuccessResponse<typeof updated> = {
        success: true,
        data: updated,
        message: `Email account ${isActive ? "activated" : "deactivated"} successfully`,
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  },

  // Delete email account
  async delete(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user;
      if (!user) {
        throw new AppError(401, "UNAUTHORIZED", "User not authenticated");
      }

      const emailAccount = await prisma.emailAccount.findFirst({
        where: { user_id: user.id },
      });

      if (!emailAccount) {
        throw new AppError(404, "NOT_FOUND", "Email account not found");
      }

      await prisma.emailAccount.delete({
        where: { id: emailAccount.id },
      });

      const response: SuccessResponse<null> = {
        success: true,
        data: null,
        message: "Email account deleted successfully",
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  },

  // Get parsed emails for user
  async getParsedEmails(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const user = req.user;
      if (!user) {
        throw new AppError(401, "UNAUTHORIZED", "User not authenticated");
      }

      const { status, limit = "50" } = req.query;

      const emailAccount = await prisma.emailAccount.findFirst({
        where: { user_id: user.id },
      });

      if (!emailAccount) {
        throw new AppError(404, "NOT_FOUND", "Email account not found");
      }

      const where: any = {
        email_account_id: emailAccount.id,
      };

      if (status && typeof status === "string") {
        where.parsing_status = status;
      }

      const parsedEmails = await prisma.parsedEmail.findMany({
        where,
        include: {
          application: {
            select: {
              id: true,
              company: true,
              position: true,
              status: true,
            },
          },
        },
        orderBy: { created_at: "desc" },
        take: parseInt(limit as string, 10),
      });

      const response: SuccessResponse<typeof parsedEmails> = {
        success: true,
        data: parsedEmails,
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  },

  // Process parsed email (manual review/approval)
  async processParsedEmail(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const user = req.user;
      if (!user) {
        throw new AppError(401, "UNAUTHORIZED", "User not authenticated");
      }

      const { id } = req.params;
      const { action, applicationData } = req.body;

      const parsedEmail = await prisma.parsedEmail.findFirst({
        where: {
          id,
          emailAccount: {
            user_id: user.id,
          },
        },
      });

      if (!parsedEmail) {
        throw new AppError(404, "NOT_FOUND", "Parsed email not found");
      }

      if (action === "create") {
        // Create application from parsed data
        const application = await prisma.$transaction(async (tx) => {
          const app = await tx.application.create({
            data: {
              user_id: user.id,
              company: applicationData.company,
              position: applicationData.position,
              location: applicationData.location || null,
              status: applicationData.status || "APPLIED",
              applied_date: new Date(),
              notes: `Auto-created from email: ${applicationData.notes || ""}`,
            },
          });

          await tx.parsedEmail.update({
            where: { id },
            data: {
              application_id: app.id,
              parsing_status: "SUCCESS",
              parsed_at: new Date(),
            },
          });

          await tx.activityLog.create({
            data: {
              application_id: app.id,
              activity_type: ActivityType.EMAIL_PARSED,
              description: "Application created from parsed email",
            },
          });

          return app;
        });

        const response: SuccessResponse<typeof application> = {
          success: true,
          data: application,
          message: "Application created from email",
        };

        return res.json(response);
      } else if (action === "ignore") {
        await prisma.parsedEmail.update({
          where: { id },
          data: { parsing_status: "FAILED" },
        });

        const response: SuccessResponse<null> = {
          success: true,
          data: null,
          message: "Email marked as ignored",
        };

        return res.json(response);
      }

      throw new AppError(
        400,
        "INVALID_ACTION",
        'Invalid action. Use "create" or "ignore"',
      );
    } catch (error) {
      next(error);
    }
  },
};
