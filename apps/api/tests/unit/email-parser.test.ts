import { emailParser } from "../../src/services/email-parser";

describe("Email Parser Service", () => {
  describe("parseEmail", () => {
    it("should parse company from subject and body", () => {
      const subject = "Application received at Google for Software Engineer";
      const body = "Thank you for applying to Google!";

      const result = emailParser.parseEmail(subject, body);

      expect(result.company).toBe("Google");
      expect(result.confidence).toBeGreaterThan(0);
    });

    it("should parse position from email", () => {
      const subject = "Interview scheduled";
      const body =
        "We would like to interview you for the Senior Software Engineer position.";

      const result = emailParser.parseEmail(subject, body);

      expect(result.position).toBe("Senior Software Engineer");
    });

    it("should parse location from email", () => {
      const subject = "Job application";
      const body = "Location: Seattle, WA. Remote work available.";

      const result = emailParser.parseEmail(subject, body);

      expect(result.location).toBe("Seattle");
    });

    it("should detect remote work", () => {
      const subject = "Application update";
      const body = "This is a remote position.";

      const result = emailParser.parseEmail(subject, body);

      expect(result.location).toBe("remote");
    });

    it("should detect APPLIED status from confirmation email", () => {
      const subject = "Application received";
      const body =
        "Thank you for applying to our company. Your application has been received.";

      const result = emailParser.parseEmail(subject, body);

      expect(result.status).toBe("APPLIED");
    });

    it("should detect PHONE_SCREEN status", () => {
      const subject = "Phone Screen Invitation";
      const body = "We would like to schedule a phone screen with you.";

      const result = emailParser.parseEmail(subject, body);

      expect(result.status).toBe("PHONE_SCREEN");
    });

    it("should detect INTERVIEW status", () => {
      const subject = "Interview Scheduled";
      const body = "We have scheduled an interview for next week.";

      const result = emailParser.parseEmail(subject, body);

      expect(result.status).toBe("INTERVIEW");
    });

    it("should detect OFFER status", () => {
      const subject = "Job Offer";
      const body = "Congratulations! We are pleased to offer you the position.";

      const result = emailParser.parseEmail(subject, body);

      expect(result.status).toBe("OFFER");
    });

    it("should detect REJECTED status", () => {
      const subject = "Application Update";
      const body =
        "Unfortunately, we have decided not to move forward with your application.";

      const result = emailParser.parseEmail(subject, body);

      expect(result.status).toBe("REJECTED");
    });

    it("should calculate confidence score correctly", () => {
      const subject =
        "Application received at Microsoft for Software Engineer position";
      const body =
        "Thank you for applying to Microsoft! Location: Seattle, WA.";

      const result = emailParser.parseEmail(subject, body);

      expect(result.confidence).toBeGreaterThanOrEqual(70);
      expect(result.confidence).toBeLessThanOrEqual(100);
    });

    it("should return low confidence for vague emails", () => {
      const subject = "Hello";
      const body = "Thanks for your interest.";

      const result = emailParser.parseEmail(subject, body);

      expect(result.confidence).toBeLessThan(50);
    });

    it("should handle company names with special characters", () => {
      const subject = "Interview at Meta";
      const body =
        "Looking forward to speaking with you about the Product Manager role.";

      const result = emailParser.parseEmail(subject, body);

      expect(result.company).toBe("Meta");
    });

    it("should extract company from careers email address", () => {
      const subject = "Your application";
      const body = "From: careers@airbnb.com";

      const result = emailParser.parseEmail(subject, body);

      expect(result.company).toBe("airbnb");
    });

    it("should parse multiple patterns in one email", () => {
      const subject =
        "Application received at Amazon for Software Development Engineer";
      const body = `
        Thank you for applying to Amazon!
        Position: Software Development Engineer
        Location: Seattle, WA
        We have received your application and will review it shortly.
      `;

      const result = emailParser.parseEmail(subject, body);

      expect(result.company).toBe("Amazon");
      expect(result.position).toBe("Software Development Engineer");
      expect(result.location).toBe("Seattle, WA");
      expect(result.status).toBe("APPLIED");
      expect(result.confidence).toBeGreaterThan(80);
    });
  });
});
