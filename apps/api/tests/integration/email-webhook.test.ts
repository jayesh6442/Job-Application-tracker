import request from "supertest";
import { testApp, createTestUser, getAuthHeader } from "../utils/test-helpers";
import { prisma } from "@repo/database";

describe("Email Webhook Integration Tests", () => {
  let authToken: string;
  let userId: string;
  let forwardingAddress: string;
  const uniqueId = `${Date.now()}-${Math.random().toString(36).substring(2, 10)}`;
  const testUser = {
    email: `webhook-test-${uniqueId}@example.com`,
    password: "TestPassword123",
    name: "Webhook Test User",
  };

  beforeAll(async () => {
    const registerRes = await createTestUser(
      testUser.email,
      testUser.password,
      testUser.name,
    );
    if (registerRes.success) {
      authToken = registerRes.data.accessToken;
      userId = registerRes.data.user.id;
    }

    // Create email account for the user
    const emailAccountRes = await request(testApp)
      .post("/api/email-accounts")
      .set(getAuthHeader(authToken));

    if (emailAccountRes.body.success) {
      forwardingAddress = emailAccountRes.body.data.forwarding_address;
    }
  });

  describe("POST /api/webhooks/email/incoming", () => {
    it("should process incoming email and auto-create application with high confidence", async () => {
      const emailPayload = {
        to: forwardingAddress,
        from: "careers@google.com",
        subject: "Application received at Google for Software Engineer",
        text: `
          Thank you for applying to Google!
          
          Position: Software Engineer
          Location: Mountain View, CA
          
          We have received your application and will review it shortly.
        `,
        html: "<p>Thank you for applying to Google!</p>",
      };

      const response = await request(testApp)
        .post("/api/webhooks/email/incoming")
        .send(emailPayload)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.autoCreated).toBe(true);
      expect(response.body.data.status).toBe("SUCCESS");
      expect(response.body.data.confidence).toBeGreaterThanOrEqual(80);
    });

    it("should process email with manual review for medium confidence", async () => {
      const emailPayload = {
        to: forwardingAddress,
        from: "hiring@unknown.com",
        subject: "Application Update",
        text: "We have received your application. Thank you.",
        html: "<p>Thank you</p>",
      };

      const response = await request(testApp)
        .post("/api/webhooks/email/incoming")
        .send(emailPayload)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.autoCreated).toBe(false);
      expect(response.body.data.status).toBe("MANUAL_REVIEW");
    });

    it("should process email with failed status for low confidence", async () => {
      const emailPayload = {
        to: forwardingAddress,
        from: "random@example.com",
        subject: "Hello",
        text: "Just saying hi!",
        html: "<p>Hi!</p>",
      };

      const response = await request(testApp)
        .post("/api/webhooks/email/incoming")
        .send(emailPayload)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.autoCreated).toBe(false);
      expect(response.body.data.status).toBe("FAILED");
    });

    it("should reject missing required fields", async () => {
      const response = await request(testApp)
        .post("/api/webhooks/email/incoming")
        .send({
          from: "test@example.com",
          // Missing 'to' and 'subject'
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe("INVALID_PAYLOAD");
    });

    it("should return 404 for unknown forwarding address", async () => {
      const emailPayload = {
        to: "jobs+unknown@jobtracker.com",
        from: "careers@example.com",
        subject: "Test",
        text: "Test email",
      };

      const response = await request(testApp)
        .post("/api/webhooks/email/incoming")
        .send(emailPayload)
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe("EMAIL_ACCOUNT_NOT_FOUND");
    });

    it("should handle interview scheduled email", async () => {
      const emailPayload = {
        to: forwardingAddress,
        from: "recruiting@microsoft.com",
        subject: "Interview Scheduled for Senior Developer position",
        text: `
          We would like to schedule an interview with you for the Senior Developer position at Microsoft.
          Location: Redmond, WA
        `,
      };

      const response = await request(testApp)
        .post("/api/webhooks/email/incoming")
        .send(emailPayload)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.status).toBe("SUCCESS");
    });

    it("should handle offer email", async () => {
      const emailPayload = {
        to: forwardingAddress,
        from: "hiring@apple.com",
        subject: "Job Offer from Apple",
        text: `
          Congratulations! We are pleased to offer you the position of iOS Engineer at Apple.
          Location: Cupertino, CA
        `,
      };

      const response = await request(testApp)
        .post("/api/webhooks/email/incoming")
        .send(emailPayload)
        .expect(201);

      expect(response.body.success).toBe(true);
    });

    it("should handle rejection email", async () => {
      const emailPayload = {
        to: forwardingAddress,
        from: "careers@netflix.com",
        subject: "Application Update",
        text: `
          Unfortunately, we have decided not to move forward with your application 
          for the Software Engineer position at Netflix.
        `,
      };

      const response = await request(testApp)
        .post("/api/webhooks/email/incoming")
        .send(emailPayload)
        .expect(201);

      expect(response.body.success).toBe(true);
    });

    it("should handle array of recipients in 'to' field", async () => {
      const emailPayload = {
        to: [forwardingAddress, "other@example.com"],
        from: "careers@amazon.com",
        subject:
          "Application received at Amazon for Software Development Engineer",
        text: "Thank you for applying to Amazon! Position: Software Development Engineer",
      };

      const response = await request(testApp)
        .post("/api/webhooks/email/incoming")
        .send(emailPayload)
        .expect(201);

      expect(response.body.success).toBe(true);
    });
  });

  describe("POST /api/email-accounts/parsed-emails/:id/process", () => {
    let parsedEmailId: string;

    beforeAll(async () => {
      // Create a pending parsed email
      const emailPayload = {
        to: forwardingAddress,
        from: "careers@testcompany.com",
        subject: "Application",
        text: "We received your application.",
      };

      const response = await request(testApp)
        .post("/api/webhooks/email/incoming")
        .send(emailPayload);

      if (response.body.success) {
        parsedEmailId = response.body.data.parsedEmailId;
      }
    });

    it("should create application from parsed email", async () => {
      if (!parsedEmailId) {
        console.log("Skipping: No parsed email available");
        return;
      }

      const response = await request(testApp)
        .post(`/api/email-accounts/parsed-emails/${parsedEmailId}/process`)
        .set(getAuthHeader(authToken))
        .send({
          action: "create",
          applicationData: {
            company: "Test Company",
            position: "Test Engineer",
            location: "Remote",
            status: "APPLIED",
            notes: "Created from email",
          },
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty("id");
      expect(response.body.data.company).toBe("Test Company");
    });

    it("should ignore parsed email", async () => {
      // Create another parsed email to ignore
      const emailPayload = {
        to: forwardingAddress,
        from: "noreply@spam.com",
        subject: "Spam",
        text: "Not a job email.",
      };

      const webhookRes = await request(testApp)
        .post("/api/webhooks/email/incoming")
        .send(emailPayload);

      if (!webhookRes.body.success) {
        console.log("Skipping: Could not create parsed email");
        return;
      }

      const ignoreEmailId = webhookRes.body.data.parsedEmailId;

      const response = await request(testApp)
        .post(`/api/email-accounts/parsed-emails/${ignoreEmailId}/process`)
        .set(getAuthHeader(authToken))
        .send({
          action: "ignore",
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain("ignored");
    });

    it("should reject invalid action", async () => {
      if (!parsedEmailId) {
        console.log("Skipping: No parsed email available");
        return;
      }

      const response = await request(testApp)
        .post(`/api/email-accounts/parsed-emails/${parsedEmailId}/process`)
        .set(getAuthHeader(authToken))
        .send({
          action: "invalid_action",
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe("INVALID_ACTION");
    });

    it("should reject processing non-existent email", async () => {
      const response = await request(testApp)
        .post("/api/email-accounts/parsed-emails/non-existent-id/process")
        .set(getAuthHeader(authToken))
        .send({
          action: "create",
          applicationData: {
            company: "Test",
            position: "Test",
          },
        })
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe("NOT_FOUND");
    });
  });
});
