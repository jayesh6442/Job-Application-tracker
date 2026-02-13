import { Router } from "express";
import { interviewController } from "../controllers/interviews.js";
import { authenticate } from "../middleware/auth.js";
import { validateBody } from "../middleware/validation.js";
import {
  createInterviewSchema,
  updateInterviewSchema,
} from "../utils/validation.js";

const router: Router = Router();

/**
 * @swagger
 * /api/interviews/upcoming:
 *   get:
 *     summary: Get upcoming interviews for the user
 *     tags: [Interviews]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: days
 *         schema:
 *           type: integer
 *           default: 7
 *         description: Number of days to look ahead
 *     responses:
 *       200:
 *         description: List of upcoming interviews
 *       401:
 *         description: Unauthorized
 */
router.get("/upcoming", authenticate, interviewController.getUpcoming);

/**
 * @swagger
 * /api/interviews/{id}:
 *   get:
 *     summary: Get a single interview by ID
 *     tags: [Interviews]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Interview details
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Interview not found
 */
router.get("/:id", authenticate, interviewController.getById);

/**
 * @swagger
 * /api/interviews/{id}:
 *   patch:
 *     summary: Update an interview
 *     tags: [Interviews]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               type:
 *                 type: string
 *                 enum: [PHONE, VIDEO, ONSITE, TECHNICAL, FINAL]
 *               scheduledAt:
 *                 type: string
 *                 format: date-time
 *               duration:
 *                 type: integer
 *               location:
 *                 type: string
 *               notes:
 *                 type: string
 *               interviewerName:
 *                 type: string
 *               status:
 *                 type: string
 *                 enum: [SCHEDULED, COMPLETED, CANCELLED, RESCHEDULED]
 *     responses:
 *       200:
 *         description: Interview updated successfully
 *       400:
 *         description: Invalid date
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Interview not found
 */
router.patch(
  "/:id",
  authenticate,
  validateBody(updateInterviewSchema),
  interviewController.update,
);

/**
 * @swagger
 * /api/interviews/{id}:
 *   delete:
 *     summary: Delete an interview
 *     tags: [Interviews]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Interview deleted successfully
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Interview not found
 */
router.delete("/:id", authenticate, interviewController.delete);

export default router;
