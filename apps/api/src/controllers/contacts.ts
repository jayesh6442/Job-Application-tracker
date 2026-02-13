import { Request, Response, NextFunction } from "express";
import { prisma, ActivityType } from "@repo/database";
import { AuthenticatedRequest, SuccessResponse } from "../types/index.js";
import { AppError } from "../middleware/error.js";

export const contactController = {
  // Create new contact
  async create(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user;
      if (!user) {
        throw new AppError(401, "UNAUTHORIZED", "User not authenticated");
      }

      const { applicationId } = req.params;
      const { name, email, phone, role, notes } = req.body;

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

      const contact = await prisma.$transaction(async (tx) => {
        // Create contact
        const contact = await tx.contact.create({
          data: {
            application_id: applicationId,
            name,
            email: email || null,
            phone: phone || null,
            role: role || null,
            notes: notes || null,
          },
        });

        // Create activity log
        await tx.activityLog.create({
          data: {
            application_id: applicationId,
            activity_type: ActivityType.CONTACT_ADDED,
            description: `Added contact: ${name}${role ? ` (${role})` : ""}`,
          },
        });

        return contact;
      });

      const response: SuccessResponse<typeof contact> = {
        success: true,
        data: contact,
        message: "Contact added successfully",
      };

      res.status(201).json(response);
    } catch (error) {
      next(error);
    }
  },

  // Get all contacts for an application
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

      const contacts = await prisma.contact.findMany({
        where: {
          application_id: applicationId,
        },
        orderBy: {
          created_at: "desc",
        },
      });

      const response: SuccessResponse<typeof contacts> = {
        success: true,
        data: contacts,
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  },

  // Get single contact
  async getById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user;
      if (!user) {
        throw new AppError(401, "UNAUTHORIZED", "User not authenticated");
      }

      const { id } = req.params;

      const contact = await prisma.contact.findFirst({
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

      if (!contact) {
        throw new AppError(404, "NOT_FOUND", "Contact not found");
      }

      const response: SuccessResponse<typeof contact> = {
        success: true,
        data: contact,
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  },

  // Update contact
  async update(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user;
      if (!user) {
        throw new AppError(401, "UNAUTHORIZED", "User not authenticated");
      }

      const { id } = req.params;
      const updateData = req.body;

      // Check contact exists and belongs to user
      const contact = await prisma.contact.findFirst({
        where: {
          id,
          application: {
            user_id: user.id,
          },
        },
      });

      if (!contact) {
        throw new AppError(404, "NOT_FOUND", "Contact not found");
      }

      const updatedContact = await prisma.contact.update({
        where: { id },
        data: {
          ...(updateData.name !== undefined && { name: updateData.name }),
          ...(updateData.email !== undefined && { email: updateData.email }),
          ...(updateData.phone !== undefined && { phone: updateData.phone }),
          ...(updateData.role !== undefined && { role: updateData.role }),
          ...(updateData.notes !== undefined && { notes: updateData.notes }),
        },
      });

      const response: SuccessResponse<typeof updatedContact> = {
        success: true,
        data: updatedContact,
        message: "Contact updated successfully",
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  },

  // Delete contact
  async delete(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user;
      if (!user) {
        throw new AppError(401, "UNAUTHORIZED", "User not authenticated");
      }

      const { id } = req.params;

      // Check contact exists and belongs to user
      const contact = await prisma.contact.findFirst({
        where: {
          id,
          application: {
            user_id: user.id,
          },
        },
      });

      if (!contact) {
        throw new AppError(404, "NOT_FOUND", "Contact not found");
      }

      await prisma.contact.delete({
        where: { id },
      });

      const response: SuccessResponse<null> = {
        success: true,
        data: null,
        message: "Contact deleted successfully",
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  },

  // Get all contacts for user across all applications
  async getAllForUser(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const user = req.user;
      if (!user) {
        throw new AppError(401, "UNAUTHORIZED", "User not authenticated");
      }

      const contacts = await prisma.contact.findMany({
        where: {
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
        orderBy: {
          created_at: "desc",
        },
      });

      const response: SuccessResponse<typeof contacts> = {
        success: true,
        data: contacts,
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  },
};
