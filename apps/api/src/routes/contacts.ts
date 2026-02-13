import { Router } from "express";
import { contactController } from "../controllers/contacts.js";
import { authenticate } from "../middleware/auth.js";
import { validateBody } from "../middleware/validation.js";
import {
  createContactSchema,
  updateContactSchema,
} from "../utils/validation.js";

const router: Router = Router({ mergeParams: true });

/**
 * @swagger
 * /api/applications/{applicationId}/contacts:
 *   post:
 *     summary: Add a new contact to an application
 *     tags: [Contacts]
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
 *               - name
 *             properties:
 *               name:
 *                 type: string
 *               email:
 *                 type: string
 *                 format: email
 *               phone:
 *                 type: string
 *               role:
 *                 type: string
 *                 description: e.g., Recruiter, Hiring Manager
 *               notes:
 *                 type: string
 *     responses:
 *       201:
 *         description: Contact added successfully
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Application not found
 */
router.post(
  "/",
  authenticate,
  validateBody(createContactSchema),
  contactController.create,
);

/**
 * @swagger
 * /api/applications/{applicationId}/contacts:
 *   get:
 *     summary: Get all contacts for an application
 *     tags: [Contacts]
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
 *         description: List of contacts
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Application not found
 */
router.get("/", authenticate, contactController.getAll);

export default router;
