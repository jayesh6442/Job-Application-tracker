import { Router } from "express";
import { emailAccountController } from "../controllers/email-accounts.js";
import { authenticate } from "../middleware/auth.js";
import { validateBody } from "../middleware/validation.js";
import {
  updateEmailAccountSchema,
  processParsedEmailSchema,
} from "../utils/validation.js";

const router: Router = Router();

// Create email account
router.post("/", authenticate, emailAccountController.create);

// Get my email account
router.get("/my-account", authenticate, emailAccountController.getMyAccount);

// Get parsed emails
router.get(
  "/parsed-emails",
  authenticate,
  emailAccountController.getParsedEmails,
);

// Process parsed email
router.post(
  "/parsed-emails/:id/process",
  authenticate,
  validateBody(processParsedEmailSchema),
  emailAccountController.processParsedEmail,
);

// Update account status
router.patch(
  "/my-account/status",
  authenticate,
  validateBody(updateEmailAccountSchema),
  emailAccountController.updateStatus,
);

// Delete account
router.delete("/my-account", authenticate, emailAccountController.delete);

export default router;
