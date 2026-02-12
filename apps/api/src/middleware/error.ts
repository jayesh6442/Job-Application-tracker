import { Request, Response, NextFunction } from "express";
import { Prisma } from "@repo/database";
import { ErrorResponse } from "../types/index.js";

export class AppError extends Error {
  constructor(
    public statusCode: number,
    public code: string,
    message: string,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export const errorHandler = (
  error: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
) => {
  console.error("Error:", error);

  // Handle custom AppError
  if (error instanceof AppError) {
    const response: ErrorResponse = {
      success: false,
      error: {
        code: error.code,
        message: error.message,
      },
    };
    return res.status(error.statusCode).json(response);
  }

  // Handle Prisma errors
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    // Unique constraint violation
    if (error.code === "P2002") {
      const fields = error.meta?.target as string[];
      const response: ErrorResponse = {
        success: false,
        error: {
          code: "DUPLICATE_ENTRY",
          message: `A record with this ${fields?.join(", ")} already exists`,
        },
      };
      return res.status(409).json(response);
    }

    // Record not found
    if (error.code === "P2025") {
      const response: ErrorResponse = {
        success: false,
        error: {
          code: "NOT_FOUND",
          message: "Record not found",
        },
      };
      return res.status(404).json(response);
    }

    // Foreign key constraint
    if (error.code === "P2003") {
      const response: ErrorResponse = {
        success: false,
        error: {
          code: "INVALID_REFERENCE",
          message: "Referenced record does not exist",
        },
      };
      return res.status(400).json(response);
    }
  }

  // Default error response
  const isDevelopment = process.env.NODE_ENV === "development";
  const response: ErrorResponse = {
    success: false,
    error: {
      code: "INTERNAL_ERROR",
      message: isDevelopment ? error.message : "An unexpected error occurred",
    },
  };

  res.status(500).json(response);
};

export const notFoundHandler = (_req: Request, res: Response) => {
  const response: ErrorResponse = {
    success: false,
    error: {
      code: "NOT_FOUND",
      message: "Route not found",
    },
  };
  res.status(404).json(response);
};
