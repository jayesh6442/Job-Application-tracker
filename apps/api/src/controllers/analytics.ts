import { Response, NextFunction } from "express";
import { prisma, ApplicationStatus } from "@repo/database";
import { AuthenticatedRequest, SuccessResponse } from "../types/index.js";
import { AppError } from "../middleware/error.js";

export const analyticsController = {
  // Get response rate analytics
  async getResponseRate(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const user = req.user;
      if (!user) {
        throw new AppError(401, "UNAUTHORIZED", "User not authenticated");
      }

      const { fromDate, toDate } = req.query;

      // Build date filter
      const dateFilter: any = { user_id: user.id };
      if (fromDate || toDate) {
        dateFilter.applied_date = {};
        if (fromDate && typeof fromDate === "string") {
          dateFilter.applied_date.gte = new Date(fromDate);
        }
        if (toDate && typeof toDate === "string") {
          dateFilter.applied_date.lte = new Date(toDate);
        }
      }

      // Get total applications
      const totalApplications = await prisma.application.count({
        where: dateFilter,
      });

      // Get applications with responses (anything beyond APPLIED status)
      const respondedApplications = await prisma.application.count({
        where: {
          ...dateFilter,
          status: {
            in: [
              "PHONE_SCREEN",
              "INTERVIEW",
              "TECHNICAL",
              "OFFER",
              "REJECTED",
              "ACCEPTED",
            ],
          },
        },
      });

      // Calculate response rate
      const responseRate =
        totalApplications > 0
          ? Math.round((respondedApplications / totalApplications) * 100)
          : 0;

      // Get response rate by company (top 10)
      const companyStats = await prisma.application.groupBy({
        by: ["company"],
        where: dateFilter,
        _count: {
          id: true,
        },
      });

      const companyResponseStats = await prisma.application.groupBy({
        by: ["company"],
        where: {
          ...dateFilter,
          status: {
            in: [
              "PHONE_SCREEN",
              "INTERVIEW",
              "TECHNICAL",
              "OFFER",
              "REJECTED",
              "ACCEPTED",
            ],
          },
        },
        _count: {
          id: true,
        },
      });

      // Calculate response rate per company
      const companyResponseRates = companyStats
        .map((company) => {
          const responded = companyResponseStats.find(
            (c) => c.company === company.company,
          );
          const total = company._count.id;
          const respondedCount = responded ? responded._count.id : 0;
          return {
            company: company.company,
            total,
            responded: respondedCount,
            responseRate:
              total > 0 ? Math.round((respondedCount / total) * 100) : 0,
          };
        })
        .sort((a, b) => b.responseRate - a.responseRate)
        .slice(0, 10);

      const response: SuccessResponse<{
        overall: {
          total: number;
          responded: number;
          responseRate: number;
        };
        byCompany: typeof companyResponseRates;
      }> = {
        success: true,
        data: {
          overall: {
            total: totalApplications,
            responded: respondedApplications,
            responseRate,
          },
          byCompany: companyResponseRates,
        },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  },

  // Get funnel conversion rates
  async getFunnel(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const user = req.user;
      if (!user) {
        throw new AppError(401, "UNAUTHORIZED", "User not authenticated");
      }

      const { fromDate, toDate } = req.query;

      // Build date filter
      const dateFilter: any = { user_id: user.id };
      if (fromDate || toDate) {
        dateFilter.applied_date = {};
        if (fromDate && typeof fromDate === "string") {
          dateFilter.applied_date.gte = new Date(fromDate);
        }
        if (toDate && typeof toDate === "string") {
          dateFilter.applied_date.lte = new Date(toDate);
        }
      }

      // Get counts for each stage
      const applied = await prisma.application.count({
        where: { ...dateFilter, status: "APPLIED" },
      });

      const phoneScreen = await prisma.application.count({
        where: { ...dateFilter, status: "PHONE_SCREEN" },
      });

      const interview = await prisma.application.count({
        where: { ...dateFilter, status: { in: ["INTERVIEW", "TECHNICAL"] } },
      });

      const offer = await prisma.application.count({
        where: { ...dateFilter, status: "OFFER" },
      });

      const accepted = await prisma.application.count({
        where: { ...dateFilter, status: "ACCEPTED" },
      });

      const rejected = await prisma.application.count({
        where: { ...dateFilter, status: "REJECTED" },
      });

      // Calculate total (all applications)
      const total = await prisma.application.count({
        where: dateFilter,
      });

      // Calculate conversion rates
      const funnel = [
        {
          stage: "Applied",
          count: total,
          conversionRate: 100, // Base 100%
          dropOffRate: 0,
        },
        {
          stage: "Phone Screen",
          count: phoneScreen,
          conversionRate:
            total > 0 ? Math.round((phoneScreen / total) * 100) : 0,
          dropOffRate:
            total > 0 ? Math.round(((total - phoneScreen) / total) * 100) : 0,
        },
        {
          stage: "Interview",
          count: interview,
          conversionRate: total > 0 ? Math.round((interview / total) * 100) : 0,
          dropOffRate:
            total > 0 ? Math.round(((total - interview) / total) * 100) : 0,
        },
        {
          stage: "Offer",
          count: offer,
          conversionRate: total > 0 ? Math.round((offer / total) * 100) : 0,
          dropOffRate:
            total > 0 ? Math.round(((total - offer) / total) * 100) : 0,
        },
        {
          stage: "Accepted",
          count: accepted,
          conversionRate: total > 0 ? Math.round((accepted / total) * 100) : 0,
          dropOffRate:
            total > 0 ? Math.round(((total - accepted) / total) * 100) : 0,
        },
      ];

      // Calculate stage-to-stage conversion
      const stageConversion = [
        {
          from: "Applied",
          to: "Phone Screen",
          conversionRate:
            total > 0 ? Math.round((phoneScreen / total) * 100) : 0,
        },
        {
          from: "Phone Screen",
          to: "Interview",
          conversionRate:
            phoneScreen > 0 ? Math.round((interview / phoneScreen) * 100) : 0,
        },
        {
          from: "Interview",
          to: "Offer",
          conversionRate:
            interview > 0 ? Math.round((offer / interview) * 100) : 0,
        },
        {
          from: "Offer",
          to: "Accepted",
          conversionRate: offer > 0 ? Math.round((accepted / offer) * 100) : 0,
        },
      ];

      const response: SuccessResponse<{
        funnel: typeof funnel;
        stageConversion: typeof stageConversion;
        summary: {
          total: number;
          rejected: number;
          successRate: number;
        };
      }> = {
        success: true,
        data: {
          funnel,
          stageConversion,
          summary: {
            total,
            rejected,
            successRate:
              total > 0 ? Math.round(((accepted + offer) / total) * 100) : 0,
          },
        },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  },
};
