import { Router } from "express";
import { interviewController } from "../controllers/interviews.js";
import { authenticate } from "../middleware/auth.js";
import { validateBody } from "../middleware/validation.js";
import {
  createInterviewSchema,
  updateInterviewSchema,
} from "../utils/validation.js";

const router: Router = Router({ mergeParams: true });

/**
 * @swagger
 * /api/applications/{applicationId}/interviews:
 *   post:
 *     summary: Schedule a new interview
 *     tags: [Interviews]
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
 *               - type
 *               - scheduledAt
 *             properties:
 *               type:
 *                 type: string
 *                 enum: [PHONE, VIDEO, ONSITE, TECHNICAL, FINAL]
 *               scheduledAt:
 *                 type: string
 *                 format: date-time
 *               duration:
 *                 type: integer
 *                 description: Duration in minutes
 *               location:
 *                 type: string
 *                 description: Video link or physical address
 *               notes:
 *                 type: string
 *               interviewerName:
 *                 type: string
 *     responses:
 *       201:
 *         description: Interview scheduled successfully
 *       400:
 *         description: Invalid date (cannot be in the past)
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Application not found
 */
router.post(
  "/",
  authenticate,
  validateBody(createInterviewSchema),
  interviewController.create,
);

/**
 * @swagger
 * /api/applications/{applicationId}/interviews:
 *   get:
 *     summary: Get all interviews for an application
 *     tags: [Interviews]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: applicationId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of interviews
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Application not found
 */
router.get("/", authenticate, interviewController.getAll);

export default router;
