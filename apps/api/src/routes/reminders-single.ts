import { Router } from "express";
import { reminderController } from "../controllers/reminders.js";
import { authenticate } from "../middleware/auth.js";
import { validateBody } from "../middleware/validation.js";
import { updateReminderSchema } from "../utils/validation.js";

const router: Router = Router();

/**
 * @swagger
 * /api/reminders:
 *   get:
 *     summary: Get all reminders for the user
 *     tags: [Reminders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [pending, sent]
 *       - in: query
 *         name: applicationId
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of reminders
 *       401:
 *         description: Unauthorized
 */
router.get("/", authenticate, reminderController.getAll);

/**
 * @swagger
 * /api/reminders/pending/count:
 *   get:
 *     summary: Get count of pending reminders
 *     tags: [Reminders]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Pending reminders count
 *       401:
 *         description: Unauthorized
 */
router.get("/pending/count", authenticate, reminderController.getPendingCount);

/**
 * @swagger
 * /api/reminders/{id}:
 *   get:
 *     summary: Get a single reminder by ID
 *     tags: [Reminders]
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
 *         description: Reminder details
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Reminder not found
 */
router.get("/:id", authenticate, reminderController.getById);

/**
 * @swagger
 * /api/reminders/{id}:
 *   patch:
 *     summary: Update a reminder
 *     tags: [Reminders]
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
 *               reminderDate:
 *                 type: string
 *                 format: date-time
 *               message:
 *                 type: string
 *               isSent:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Reminder updated successfully
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Reminder not found
 */
router.patch(
  "/:id",
  authenticate,
  validateBody(updateReminderSchema),
  reminderController.update,
);

/**
 * @swagger
 * /api/reminders/{id}:
 *   delete:
 *     summary: Delete a reminder
 *     tags: [Reminders]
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
 *         description: Reminder deleted successfully
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Reminder not found
 */
router.delete("/:id", authenticate, reminderController.delete);

export default router;
