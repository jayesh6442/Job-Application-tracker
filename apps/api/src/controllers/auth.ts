import { Request, Response, NextFunction } from "express";
import { prisma } from "@repo/database";
import {
  AuthenticatedRequest,
  AuthResponse,
  SuccessResponse,
} from "../types/index.js";
import {
  hashPassword,
  comparePassword,
  generateTokens,
  verifyRefreshToken,
} from "../utils/auth.js";
import { AppError } from "../middleware/error.js";

export const authController = {
  // Register new user
  async register(req: Request, res: Response, next: NextFunction) {
    try {
      const { email, password, name } = req.body;

      // Check if user already exists
      const existingUser = await prisma.user.findUnique({
        where: { email },
      });

      if (existingUser) {
        throw new AppError(
          409,
          "USER_EXISTS",
          "A user with this email already exists",
        );
      }

      // Hash password
      const passwordHash = await hashPassword(password);

      // Create user
      const user = await prisma.user.create({
        data: {
          email,
          password_hash: passwordHash,
          name: name || null,
        },
      });

      // Generate tokens
      const { accessToken, refreshToken } = generateTokens(user.id, user.email);

      // Store refresh token in database
      await prisma.session.create({
        data: {
          user_id: user.id,
          token: refreshToken,
          expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
        },
      });

      const response: SuccessResponse<AuthResponse> = {
        success: true,
        data: {
          user: {
            id: user.id,
            email: user.email,
            name: user.name,
          },
          accessToken,
          refreshToken,
        },
        message: "User registered successfully",
      };

      res.status(201).json(response);
    } catch (error) {
      next(error);
    }
  },

  // Login user
  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const { email, password } = req.body;

      // Find user
      const user = await prisma.user.findUnique({
        where: { email },
      });

      if (!user) {
        throw new AppError(
          401,
          "INVALID_CREDENTIALS",
          "Invalid email or password",
        );
      }

      // Verify password
      const isValidPassword = await comparePassword(
        password,
        user.password_hash,
      );

      if (!isValidPassword) {
        throw new AppError(
          401,
          "INVALID_CREDENTIALS",
          "Invalid email or password",
        );
      }

      // Generate tokens
      const { accessToken, refreshToken } = generateTokens(user.id, user.email);

      // Store refresh token in database (delete existing sessions first to avoid conflicts)
      await prisma.session.deleteMany({
        where: { user_id: user.id },
      });

      await prisma.session.create({
        data: {
          user_id: user.id,
          token: refreshToken,
          expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
        },
      });

      const response: SuccessResponse<AuthResponse> = {
        success: true,
        data: {
          user: {
            id: user.id,
            email: user.email,
            name: user.name,
          },
          accessToken,
          refreshToken,
        },
        message: "Login successful",
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  },

  // Logout user
  async logout(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { refreshToken } = req.body;
      const user = req.user;

      if (refreshToken) {
        // Delete specific session
        await prisma.session.deleteMany({
          where: {
            token: refreshToken,
          },
        });
      } else if (user) {
        // Delete all user sessions (logout from all devices)
        await prisma.session.deleteMany({
          where: {
            user_id: user.id,
          },
        });
      }

      const response: SuccessResponse<null> = {
        success: true,
        data: null,
        message: "Logout successful",
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  },

  // Refresh access token
  async refresh(req: Request, res: Response, next: NextFunction) {
    try {
      const { refreshToken } = req.body;

      // Verify refresh token
      let decoded;
      try {
        decoded = verifyRefreshToken(refreshToken);
      } catch (error) {
        throw new AppError(
          401,
          "INVALID_TOKEN",
          "Invalid or expired refresh token",
        );
      }

      if (decoded.type !== "refresh") {
        throw new AppError(401, "INVALID_TOKEN", "Invalid token type");
      }

      // Check if token exists in database
      const session = await prisma.session.findFirst({
        where: {
          token: refreshToken,
          expires_at: {
            gt: new Date(),
          },
        },
      });

      if (!session) {
        throw new AppError(
          401,
          "INVALID_TOKEN",
          "Invalid or expired refresh token",
        );
      }

      // Get user
      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
      });

      if (!user) {
        throw new AppError(401, "USER_NOT_FOUND", "User not found");
      }

      // Generate new tokens
      const tokens = generateTokens(user.id, user.email);

      // Update session with new refresh token
      await prisma.session.update({
        where: { id: session.id },
        data: {
          token: tokens.refreshToken,
          expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        },
      });

      const response: SuccessResponse<AuthResponse> = {
        success: true,
        data: {
          user: {
            id: user.id,
            email: user.email,
            name: user.name,
          },
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
        },
        message: "Token refreshed successfully",
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  },

  // Get current user
  async me(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user;

      if (!user) {
        throw new AppError(401, "UNAUTHORIZED", "User not authenticated");
      }

      const response: SuccessResponse<typeof user> = {
        success: true,
        data: user,
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  },

  // Update profile
  async updateProfile(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const user = req.user;

      if (!user) {
        throw new AppError(401, "UNAUTHORIZED", "User not authenticated");
      }

      const { name, email } = req.body;

      // Check if email is already taken by another user
      if (email && email !== user.email) {
        const existingUser = await prisma.user.findUnique({
          where: { email },
        });

        if (existingUser) {
          throw new AppError(409, "EMAIL_EXISTS", "Email is already taken");
        }
      }

      // Update user
      const updatedUser = await prisma.user.update({
        where: { id: user.id },
        data: {
          ...(name !== undefined && { name }),
          ...(email !== undefined && { email }),
        },
      });

      const response: SuccessResponse<typeof updatedUser> = {
        success: true,
        data: updatedUser,
        message: "Profile updated successfully",
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  },

  // Change password
  async changePassword(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const user = req.user;

      if (!user) {
        throw new AppError(401, "UNAUTHORIZED", "User not authenticated");
      }

      const { currentPassword, newPassword } = req.body;

      // Verify current password
      const isValidPassword = await comparePassword(
        currentPassword,
        user.password_hash,
      );

      if (!isValidPassword) {
        throw new AppError(
          401,
          "INVALID_PASSWORD",
          "Current password is incorrect",
        );
      }

      // Hash new password
      const newPasswordHash = await hashPassword(newPassword);

      // Update password
      await prisma.user.update({
        where: { id: user.id },
        data: {
          password_hash: newPasswordHash,
        },
      });

      // Delete all sessions to force re-login
      await prisma.session.deleteMany({
        where: { user_id: user.id },
      });

      const response: SuccessResponse<null> = {
        success: true,
        data: null,
        message: "Password changed successfully. Please log in again.",
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  },
};
