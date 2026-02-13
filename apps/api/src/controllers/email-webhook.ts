import { Request, Response, NextFunction } from "express";
import { emailParser } from "../services/email-parser.js";
import { SuccessResponse } from "../types/index.js";

export const emailWebhookController = {
  // Receive incoming email webhook
  async receiveEmail(req: Request, res: Response, next: NextFunction) {
    try {
      const { to, subject, text, html, from } = req.body;

      if (!to || !subject) {
        return res.status(400).json({
          success: false,
          error: {
            code: "INVALID_PAYLOAD",
            message: "Missing required fields: to, subject",
          },
        });
      }

      // Extract forwarding address (handle multiple recipients)
      const forwardingAddress = Array.isArray(to) ? to[0] : to;
      const rawEmail = JSON.stringify({ from, to, subject, text, html });

      // Process the email
      const result = await emailParser.processIncomingEmail(
        forwardingAddress,
        subject,
        text || html || "",
        rawEmail,
      );

      if (!result) {
        return res.status(404).json({
          success: false,
          error: {
            code: "EMAIL_ACCOUNT_NOT_FOUND",
            message: "No active email account found for this address",
          },
        });
      }

      const response: SuccessResponse<{
        parsedEmailId: string;
        status: string;
        autoCreated: boolean;
        confidence?: number;
      }> = {
        success: true,
        data: {
          parsedEmailId: result.parsedEmail.id,
          status: result.parsedEmail.parsing_status,
          autoCreated: result.autoCreated,
          confidence: (result.parsedEmail.parsed_data as any)?.confidence,
        },
        message: result.autoCreated
          ? "Email parsed and application auto-created"
          : "Email parsed successfully",
      };

      res.status(201).json(response);
    } catch (error) {
      next(error);
    }
  },
};
