import request from "supertest";
import { testApp } from "../utils/test-helpers";

/**
 * E2E Test: Complete User Flow
 * Tests the entire application lifecycle from registration to tracking
 */
describe("E2E: Complete User Flow", () => {
  const user = {
    email: `e2e-user-${Date.now()}@example.com`,
    password: "TestPassword123",
    name: "E2E Test User",
  };

  let tokens: { accessToken: string; refreshToken: string };
  let applicationId: string;
  let interviewId: string;
  let contactId: string;

  describe("1. User Registration & Authentication", () => {
    it("should register new user", async () => {
      const res = await request(testApp)
        .post("/api/auth/register")
        .send(user)
        .expect(201);

      expect(res.body.success).toBe(true);
      expect(res.body.data.user.email).toBe(user.email);
      tokens = {
        accessToken: res.body.data.accessToken,
        refreshToken: res.body.data.refreshToken,
      };
    });

    it("should login successfully", async () => {
      const res = await request(testApp)
        .post("/api/auth/login")
        .send({
          email: user.email,
          password: user.password,
        })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.accessToken).toBeDefined();
    });

    it("should get user profile", async () => {
      const res = await request(testApp)
        .get("/api/auth/me")
        .set("Authorization", `Bearer ${tokens.accessToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.email).toBe(user.email);
    });
  });

  describe("2. Application Management", () => {
    it("should create new job application", async () => {
      const res = await request(testApp)
        .post("/api/applications")
        .set("Authorization", `Bearer ${tokens.accessToken}`)
        .send({
          company: "Google",
          position: "Senior Software Engineer",
          location: "Mountain View, CA",
          status: "APPLIED",
          notes: "Applied through referral",
        })
        .expect(201);

      expect(res.body.success).toBe(true);
      expect(res.body.data.company).toBe("Google");
      applicationId = res.body.data.id;
    });

    it("should list all applications", async () => {
      const res = await request(testApp)
        .get("/api/applications")
        .set("Authorization", `Bearer ${tokens.accessToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.applications.length).toBeGreaterThan(0);
    });

    it("should get application details", async () => {
      const res = await request(testApp)
        .get(`/api/applications/${applicationId}`)
        .set("Authorization", `Bearer ${tokens.accessToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBe(applicationId);
    });

    it("should update application status", async () => {
      const res = await request(testApp)
        .patch(`/api/applications/${applicationId}`)
        .set("Authorization", `Bearer ${tokens.accessToken}`)
        .send({
          status: "PHONE_SCREEN",
          notes: "Recruiter reached out",
        })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe("PHONE_SCREEN");
    });
  });

  describe("3. Interview Management", () => {
    it("should schedule an interview", async () => {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 7);

      const res = await request(testApp)
        .post(`/api/applications/${applicationId}/interviews`)
        .set("Authorization", `Bearer ${tokens.accessToken}`)
        .send({
          type: "PHONE",
          scheduledAt: futureDate.toISOString(),
          duration: 30,
          location: "Phone call",
          interviewerName: "John Smith",
        })
        .expect(201);

      expect(res.body.success).toBe(true);
      expect(res.body.data.type).toBe("PHONE");
      interviewId = res.body.data.id;
    });

    it("should list application interviews", async () => {
      const res = await request(testApp)
        .get(`/api/applications/${applicationId}/interviews`)
        .set("Authorization", `Bearer ${tokens.accessToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBeGreaterThan(0);
    });

    it("should get upcoming interviews", async () => {
      const res = await request(testApp)
        .get("/api/interviews/upcoming")
        .set("Authorization", `Bearer ${tokens.accessToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });
  });

  describe("4. Contact Management", () => {
    it("should add a contact", async () => {
      const res = await request(testApp)
        .post(`/api/applications/${applicationId}/contacts`)
        .set("Authorization", `Bearer ${tokens.accessToken}`)
        .send({
          name: "Jane Doe",
          email: "jane@google.com",
          role: "Recruiter",
          notes: "Very responsive",
        })
        .expect(201);

      expect(res.body.success).toBe(true);
      expect(res.body.data.name).toBe("Jane Doe");
      contactId = res.body.data.id;
    });

    it("should list application contacts", async () => {
      const res = await request(testApp)
        .get(`/api/applications/${applicationId}/contacts`)
        .set("Authorization", `Bearer ${tokens.accessToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBeGreaterThan(0);
    });
  });

  describe("5. Analytics & Statistics", () => {
    it("should get application stats", async () => {
      const res = await request(testApp)
        .get("/api/applications/stats")
        .set("Authorization", `Bearer ${tokens.accessToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty("total");
      expect(res.body.data).toHaveProperty("statusBreakdown");
    });

    it("should get response rate analytics", async () => {
      const res = await request(testApp)
        .get("/api/analytics/response-rate")
        .set("Authorization", `Bearer ${tokens.accessToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty("overall");
    });

    it("should get funnel conversion rates", async () => {
      const res = await request(testApp)
        .get("/api/analytics/funnel")
        .set("Authorization", `Bearer ${tokens.accessToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty("funnel");
    });
  });

  describe("6. Cleanup", () => {
    it("should delete contact", async () => {
      await request(testApp)
        .delete(`/api/contacts/${contactId}`)
        .set("Authorization", `Bearer ${tokens.accessToken}`)
        .expect(200);
    });

    it("should delete interview", async () => {
      await request(testApp)
        .delete(`/api/interviews/${interviewId}`)
        .set("Authorization", `Bearer ${tokens.accessToken}`)
        .expect(200);
    });

    it("should delete application", async () => {
      await request(testApp)
        .delete(`/api/applications/${applicationId}`)
        .set("Authorization", `Bearer ${tokens.accessToken}`)
        .expect(200);
    });

    it("should logout user", async () => {
      const res = await request(testApp)
        .post("/api/auth/logout")
        .set("Authorization", `Bearer ${tokens.accessToken}`)
        .send({ refreshToken: tokens.refreshToken })
        .expect(200);

      expect(res.body.success).toBe(true);
    });
  });
});
