import { Router } from "express";
import { reminderController } from "../controllers/reminders.js";
import { authenticate } from "../middleware/auth.js";
import { validateBody } from "../middleware/validation.js";
import {
  createReminderSchema,
  updateReminderSchema,
} from "../utils/validation.js";

const router: Router = Router({ mergeParams: true });

/**
 * @swagger
 * /api/applications/{applicationId}/reminders:
 *   post:
 *     summary: Create a reminder for an application
 *     tags: [Reminders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: applicationId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - reminderDate
 *               - message
 *             properties:
 *               reminderDate:
 *                 type: string
 *                 format: date-time
 *               message:
 *                 type: string
 *     responses:
 *       201:
 *         description: Reminder created
 *       400:
 *         description: Invalid date
 *       401:
 *         description: Unauthorized
 */
router.post(
  "/",
  authenticate,
  validateBody(createReminderSchema),
  reminderController.create,
);

/**
 * @swagger
 * /api/applications/{applicationId}/reminders:
 *   get:
 *     summary: Get reminders for an application
 *     tags: [Reminders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: applicationId
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [pending, sent]
 *     responses:
 *       200:
 *         description: List of reminders
 *       401:
 *         description: Unauthorized
 */
router.get("/", authenticate, reminderController.getAll);

export default router;
