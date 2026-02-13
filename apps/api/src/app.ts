import express, { Application } from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import swaggerJsdoc from "swagger-jsdoc";
import swaggerUi from "swagger-ui-express";
import { errorHandler, notFoundHandler } from "./middleware/error.js";
import authRoutes from "./routes/auth.js";
import applicationRoutes from "./routes/applications.js";
import interviewRoutes from "./routes/interviews.js";
import interviewSingleRoutes from "./routes/interviews-single.js";
import contactRoutes from "./routes/contacts.js";
import contactSingleRoutes from "./routes/contacts-single.js";
import analyticsRoutes from "./routes/analytics.js";
import reminderRoutes from "./routes/reminders.js";
import reminderSingleRoutes from "./routes/reminders-single.js";
import emailAccountRoutes from "./routes/email-accounts.js";
import emailWebhookRoutes from "./routes/email-webhook.js";

const app: Application = express();

// Security middleware
app.use(helmet());

// CORS configuration
const corsOptions = {
  origin: process.env.CORS_ORIGIN || "http://localhost:3000",
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
};
app.use(cors(corsOptions));

// Rate limiting (skip in test environment)
const isTestEnv = process.env.NODE_ENV === "test";

const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || "900000"), // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || "100"),
  skip: () => isTestEnv,
  message: {
    success: false,
    error: {
      code: "RATE_LIMIT_EXCEEDED",
      message: "Too many requests, please try again later",
    },
  },
});
app.use(limiter);

// Stricter rate limiting for auth endpoints (skip in test environment)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 attempts
  skip: () => isTestEnv,
  message: {
    success: false,
    error: {
      code: "RATE_LIMIT_EXCEEDED",
      message: "Too many authentication attempts, please try again later",
    },
  },
  skipSuccessfulRequests: true,
});

// Body parsing
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Swagger configuration
const swaggerOptions = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Job Tracker API",
      version: "1.0.0",
      description: "API for Job Tracker application",
    },
    servers: [
      {
        url: `http://localhost:${process.env.PORT || 3001}/api`,
        description: "Development server",
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
    },
  },
  apis: ["./src/routes/*.ts"],
};

const specs = swaggerJsdoc(swaggerOptions);
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(specs));

// Health check
app.get("/health", (_req, res) => {
  res.json({
    success: true,
    data: {
      status: "healthy",
      timestamp: new Date().toISOString(),
      version: "1.0.0",
    },
  });
});

// API routes
app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/applications", applicationRoutes);
app.use("/api/applications/:applicationId/interviews", interviewRoutes);
app.use("/api/applications/:applicationId/contacts", contactRoutes);
app.use("/api/applications/:applicationId/reminders", reminderRoutes);
app.use("/api/interviews", interviewSingleRoutes);
app.use("/api/contacts", contactSingleRoutes);
app.use("/api/reminders", reminderSingleRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/email-accounts", emailAccountRoutes);
app.use("/api/webhooks/email", emailWebhookRoutes);

// Error handling
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
