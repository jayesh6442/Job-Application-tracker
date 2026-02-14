import {
  prisma,
  ParsingStatus,
  ActivityType,
  ApplicationStatus,
  Prisma,
} from "@repo/database";

interface ParsedEmailData {
  company?: string;
  position?: string;
  location?: string;
  status?: ApplicationStatus;
  confidence: number;
  // [key: string]: any;
}

interface ParsedEmailSummary {
  id: string;
  parsing_status: ParsingStatus;
  parsed_data: unknown;
}

interface ApplicationSummary {
  id: string;
}

type ProcessIncomingEmailResult =
  | {
      parsedEmail: ParsedEmailSummary;
      autoCreated: false;
    }
  | {
      parsedEmail: ParsedEmailSummary;
      application: ApplicationSummary;
      autoCreated: true;
    };

interface EmailParser {
  parseEmail(subject: string, body: string): ParsedEmailData;
  processIncomingEmail(
    forwardingAddress: string,
    subject: string,
    body: string,
    rawEmail: string,
  ): Promise<ProcessIncomingEmailResult | null>;
}

// Email patterns for common job application emails
const patterns = {
  // Company names (look for "at Company" or "Company Team" or "from Company")
  company: [
    /at\s+([A-Z][A-Za-z0-9\s&]+?)(?:\s*(?:\.|,|\(|for|position|role|team))/i,
    /from\s+([A-Z][A-Za-z0-9\s&]+?)(?:\s*(?:\.|,|\(|team))/i,
    /(?:team|careers|hiring)\s*@\s*([a-z0-9-]+)\.com/i,
    /([A-Z][A-Za-z0-9\s&]+?)\s+(?:careers|hiring|recruiting)/i,
    /thank\s+you\s+for\s+applying\s+to\s+([A-Z][A-Za-z0-9\s&]+)/i,
    /your\s+application\s+(?:to|for)\s+([A-Z][A-Za-z0-9\s&]+)/i,
  ],

  // Position/Role
  position: [
    /(?:position|role|job)\s*:?\s*([A-Z][A-Za-z0-9\s\/\-]+(?:Engineer|Developer|Manager|Designer|Analyst|Specialist|Director|Lead))/i,
    /([A-Z][A-Za-z0-9\s\/\-]+(?:Engineer|Developer|Manager|Designer|Analyst|Specialist|Director|Lead))/i,
    /for\s+the\s+([A-Z][A-Za-z0-9\s\/\-]+(?:position|role))/i,
  ],

  // Location
  location: [
    /(?:location|office|based\s+in)\s*:?\s*([A-Z][a-z]+(?:,\s*[A-Z]{2})?)/i,
    /(?:remote|hybrid|onsite)/i,
  ],

  // Status indicators
  status: {
    confirmation:
      /(?:application\s+received|received\s+your\s+application|thank\s+you\s+for\s+applying)/i,
    phoneScreen: /(?:phone\s+screen|initial\s+interview|recruiter\s+call)/i,
    interview:
      /(?:interview\s+scheduled|schedule\s+an\s+interview|interview\s+invitation)/i,
    offer: /(?:job\s+offer|offer\s+letter|congratulations.*offer)/i,
    rejection:
      /(?:not\s+moving\s+forward|position\s+has\s+been\s+filled|decided\s+not\s+to\s+move|unfortunately)/i,
  },
};

export const emailParser: EmailParser = {
  parseEmail(subject: string, body: string): ParsedEmailData {
    const fullText = `${subject} ${body}`;
    let confidence = 0;
    const result: ParsedEmailData = {
      confidence: 0,
    };

    // Parse company
    for (const pattern of patterns.company) {
      const match = fullText.match(pattern);
      if (match) {
        result.company = match[1].trim();
        confidence += 30;
        break;
      }
    }

    // Parse position
    for (const pattern of patterns.position) {
      const match = fullText.match(pattern);
      if (match) {
        result.position = match[1].trim();
        confidence += 30;
        break;
      }
    }

    // Parse location
    for (const pattern of patterns.location) {
      const match = fullText.match(pattern);
      if (match) {
        if (match[1]) {
          result.location = match[1].trim();
        } else if (match[0]) {
          // Matched remote/hybrid/onsite
          result.location = match[0].trim();
        }
        confidence += 10;
        break;
      }
    }

    // Determine status
    if (patterns.status.offer.test(fullText)) {
      result.status = "OFFER";
      confidence += 30;
    } else if (patterns.status.rejection.test(fullText)) {
      result.status = "REJECTED";
      confidence += 30;
    } else if (patterns.status.interview.test(fullText)) {
      result.status = "INTERVIEW";
      confidence += 30;
    } else if (patterns.status.phoneScreen.test(fullText)) {
      result.status = "PHONE_SCREEN";
      confidence += 30;
    } else if (patterns.status.confirmation.test(fullText)) {
      result.status = "APPLIED";
      confidence += 30;
    }

    result.confidence = Math.min(confidence, 100);
    return result;
  },

  async processIncomingEmail(
    forwardingAddress: string,
    subject: string,
    body: string,
    rawEmail: string,
  ): Promise<ProcessIncomingEmailResult | null> {
    // Find email account by forwarding address
    const emailAccount = await prisma.emailAccount.findFirst({
      where: {
        forwarding_address: forwardingAddress,
        is_active: true,
      },
    });

    if (!emailAccount) {
      console.log(`No active email account found for: ${forwardingAddress}`);
      return null;
    }

    // Parse the email
    const parsedData = this.parseEmail(subject, body);

    // Determine parsing status based on confidence
    let parsingStatus: ParsingStatus = "PENDING";
    if (parsedData.confidence >= 80) {
      parsingStatus = "SUCCESS";
    } else if (parsedData.confidence >= 50) {
      parsingStatus = "MANUAL_REVIEW";
    } else {
      parsingStatus = "FAILED";
    }

    // Store parsed email
    const parsedDataJson = parsedData as unknown as Prisma.InputJsonValue;

    const parsedEmail = await prisma.parsedEmail.create({
      data: {
        email_account_id: emailAccount.id,
        raw_email: rawEmail,
        parsed_data: parsedDataJson,
        parsing_status: parsingStatus,
        parsing_error:
          parsedData.confidence < 50 ? "Low confidence parsing" : null,
      },
    });

    // If high confidence, auto-create application
    if (
      parsingStatus === "SUCCESS" &&
      parsedData.company &&
      parsedData.position
    ) {
      const application = await prisma.$transaction(async (tx) => {
        const app = await tx.application.create({
          data: {
            user_id: emailAccount.user_id,
            company: parsedData.company!,
            position: parsedData.position!,
            location: parsedData.location || null,
            status: parsedData.status || "APPLIED",
            applied_date: new Date(),
            notes: `Auto-created from email parsing (confidence: ${parsedData.confidence}%)`,
          },
        });

        await tx.parsedEmail.update({
          where: { id: parsedEmail.id },
          data: {
            application_id: app.id,
            parsed_at: new Date(),
          },
        });

        await tx.activityLog.create({
          data: {
            application_id: app.id,
            activity_type: ActivityType.EMAIL_PARSED,
            description: `Application auto-created from email: ${parsedData.company} - ${parsedData.position}`,
          },
        });

        return app;
      });

      return {
        parsedEmail,
        application,
        autoCreated: true,
      };
    }

    return {
      parsedEmail,
      autoCreated: false,
    };
  },
};
