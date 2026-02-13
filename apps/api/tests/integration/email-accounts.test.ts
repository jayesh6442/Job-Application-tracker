import request from "supertest";
import { testApp, createTestUser, getAuthHeader } from "../utils/test-helpers";

describe("Email Accounts API Integration Tests", () => {
  let authToken: string;
  let userId: string;
  const uniqueId = `${Date.now()}-${Math.random().toString(36).substring(2, 10)}`;
  const testUser = {
    email: `email-test-${uniqueId}@example.com`,
    password: "TestPassword123",
    name: "Email Test User",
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
  });

  describe("POST /api/email-accounts", () => {
    it("should create an email account", async () => {
      const response = await request(testApp)
        .post("/api/email-accounts")
        .set(getAuthHeader(authToken))
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty("id");
      expect(response.body.data).toHaveProperty("forwarding_address");
      expect(response.body.data.user_id).toBe(userId);
      expect(response.body.data.is_active).toBe(true);
    });

    it("should reject duplicate email account creation", async () => {
      // Second attempt should fail with 409
      const response = await request(testApp)
        .post("/api/email-accounts")
        .set(getAuthHeader(authToken))
        .expect(409);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe("ACCOUNT_EXISTS");
    });

    it("should reject unauthenticated requests", async () => {
      const response = await request(testApp)
        .post("/api/email-accounts")
        .expect(401);

      expect(response.body.success).toBe(false);
    });
  });

  describe("GET /api/email-accounts/me", () => {
    it("should get user email account", async () => {
      const response = await request(testApp)
        .get("/api/email-accounts/me")
        .set(getAuthHeader(authToken))
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty("id");
      expect(response.body.data.user_id).toBe(userId);
    });

    it("should reject unauthenticated requests", async () => {
      const response = await request(testApp)
        .get("/api/email-accounts/me")
        .expect(401);

      expect(response.body.success).toBe(false);
    });
  });

  describe("PATCH /api/email-accounts/status", () => {
    it("should update email account status to inactive", async () => {
      const response = await request(testApp)
        .patch("/api/email-accounts/status")
        .set(getAuthHeader(authToken))
        .send({ isActive: false })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.is_active).toBe(false);
    });

    it("should update email account status to active", async () => {
      const response = await request(testApp)
        .patch("/api/email-accounts/status")
        .set(getAuthHeader(authToken))
        .send({ isActive: true })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.is_active).toBe(true);
    });

    it("should reject unauthenticated requests", async () => {
      const response = await request(testApp)
        .patch("/api/email-accounts/status")
        .send({ isActive: false })
        .expect(401);

      expect(response.body.success).toBe(false);
    });
  });

  describe("GET /api/email-accounts/parsed-emails", () => {
    it("should get parsed emails for user", async () => {
      const response = await request(testApp)
        .get("/api/email-accounts/parsed-emails")
        .set(getAuthHeader(authToken))
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
    });

    it("should support status filtering", async () => {
      const response = await request(testApp)
        .get("/api/email-accounts/parsed-emails?status=PENDING")
        .set(getAuthHeader(authToken))
        .expect(200);

      expect(response.body.success).toBe(true);
    });

    it("should reject unauthenticated requests", async () => {
      const response = await request(testApp)
        .get("/api/email-accounts/parsed-emails")
        .expect(401);

      expect(response.body.success).toBe(false);
    });
  });

  describe("DELETE /api/email-accounts", () => {
    it("should delete email account", async () => {
      const response = await request(testApp)
        .delete("/api/email-accounts")
        .set(getAuthHeader(authToken))
        .expect(200);

      expect(response.body.success).toBe(true);
    });

    it("should return 404 when trying to get deleted account", async () => {
      const response = await request(testApp)
        .get("/api/email-accounts/me")
        .set(getAuthHeader(authToken))
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe("NOT_FOUND");
    });

    it("should reject unauthenticated requests", async () => {
      const response = await request(testApp)
        .delete("/api/email-accounts")
        .expect(401);

      expect(response.body.success).toBe(false);
    });
  });
});
