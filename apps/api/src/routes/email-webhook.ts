import { Router } from "express";
import { emailWebhookController } from "../controllers/email-webhook.js";

const router: Router = Router();

// Public webhook endpoint for receiving emails
router.post("/incoming", emailWebhookController.receiveEmail);

export default router;
