import { Router } from "express";
import { applicationController } from "../controllers/applications.js";
import { authenticate } from "../middleware/auth.js";
import { validateBody } from "../middleware/validation.js";
import {
  createApplicationSchema,
  updateApplicationSchema,
} from "../utils/validation.js";

const router: Router = Router();

/**
 * @swagger
 * /api/applications:
 *   post:
 *     summary: Create a new job application
 *     tags: [Applications]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - company
 *               - position
 *             properties:
 *               company:
 *                 type: string
 *                 maxLength: 200
 *               position:
 *                 type: string
 *                 maxLength: 200
 *               location:
 *                 type: string
 *                 maxLength: 200
 *               jobUrl:
 *                 type: string
 *                 format: uri
 *               status:
 *                 type: string
 *                 enum: [APPLIED, PHONE_SCREEN, INTERVIEW, TECHNICAL, OFFER, REJECTED, WITHDRAWN, ACCEPTED]
 *                 default: APPLIED
 *               appliedDate:
 *                 type: string
 *                 format: date-time
 *               notes:
 *                 type: string
 *                 maxLength: 5000
 *               salaryRange:
 *                 type: string
 *                 maxLength: 100
 *     responses:
 *       201:
 *         description: Application created successfully
 *       401:
 *         description: Unauthorized
 */
router.post(
  "/",
  authenticate,
  validateBody(createApplicationSchema),
  applicationController.create,
);

/**
 * @swagger
 * /api/applications:
 *   get:
 *     summary: Get all applications with filtering and pagination
 *     tags: [Applications]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *         description: Filter by status (comma-separated for multiple)
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search in company or position
 *       - in: query
 *         name: fromDate
 *         schema:
 *           type: string
 *           format: date
 *         description: Filter from date
 *       - in: query
 *         name: toDate
 *         schema:
 *           type: string
 *           format: date
 *         description: Filter to date
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [applied_date, company, position, status, created_at, updated_at]
 *           default: applied_date
 *       - in: query
 *         name: sortOrder
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: desc
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *     responses:
 *       200:
 *         description: List of applications with pagination
 *       401:
 *         description: Unauthorized
 */
router.get("/", authenticate, applicationController.getAll);

/**
 * @swagger
 * /api/applications/stats:
 *   get:
 *     summary: Get application statistics
 *     tags: [Applications]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: fromDate
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: toDate
 *         schema:
 *           type: string
 *           format: date
 *     responses:
 *       200:
 *         description: Application statistics
 *       401:
 *         description: Unauthorized
 */
router.get("/stats", authenticate, applicationController.getStats);

/**
 * @swagger
 * /api/applications/{id}:
 *   get:
 *     summary: Get a single application by ID
 *     tags: [Applications]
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
 *         description: Application details
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Application not found
 */
router.get("/:id", authenticate, applicationController.getById);

/**
 * @swagger
 * /api/applications/{id}:
 *   patch:
 *     summary: Update an application
 *     tags: [Applications]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               company:
 *                 type: string
 *               position:
 *                 type: string
 *               location:
 *                 type: string
 *               jobUrl:
 *                 type: string
 *               status:
 *                 type: string
 *                 enum: [APPLIED, PHONE_SCREEN, INTERVIEW, TECHNICAL, OFFER, REJECTED, WITHDRAWN, ACCEPTED]
 *               appliedDate:
 *                 type: string
 *               notes:
 *                 type: string
 *               salaryRange:
 *                 type: string
 *     responses:
 *       200:
 *         description: Application updated successfully
 *       400:
 *         description: Invalid status transition
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Application not found
 */
router.patch(
  "/:id",
  authenticate,
  validateBody(updateApplicationSchema),
  applicationController.update,
);

/**
 * @swagger
 * /api/applications/{id}:
 *   delete:
 *     summary: Delete an application
 *     tags: [Applications]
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
 *         description: Application deleted successfully
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Application not found
 */
router.delete("/:id", authenticate, applicationController.delete);

export default router;
