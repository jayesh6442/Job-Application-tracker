import { Router } from "express";
import { analyticsController } from "../controllers/analytics.js";
import { authenticate } from "../middleware/auth.js";

const router: Router = Router();

/**
 * @swagger
 * /api/analytics/response-rate:
 *   get:
 *     summary: Get response rate analytics
 *     tags: [Analytics]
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
 *         description: Response rate data with company breakdown
 *       401:
 *         description: Unauthorized
 */
router.get("/response-rate", authenticate, analyticsController.getResponseRate);

/**
 * @swagger
 * /api/analytics/funnel:
 *   get:
 *     summary: Get funnel conversion rates
 *     tags: [Analytics]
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
 *         description: Funnel conversion data
 *       401:
 *         description: Unauthorized
 */
router.get("/funnel", authenticate, analyticsController.getFunnel);

export default router;
