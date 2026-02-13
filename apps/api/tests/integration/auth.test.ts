import request from "supertest";
import { testApp } from "../utils/test-helpers";

describe("Auth API Integration Tests", () => {
  // Use truly unique email with timestamp + random string
  const uniqueId = `${Date.now()}-${Math.random().toString(36).substring(2, 10)}`;
  const testUser = {
    email: `auth-test-${uniqueId}@example.com`,
    password: "TestPassword123",
    name: "Auth Test User",
  };

  let accessToken: string;
  let refreshToken: string;

  describe("User Registration Flow", () => {
    it("should complete full auth flow", async () => {
      // 1. Register
      const registerRes = await request(testApp)
        .post("/api/auth/register")
        .send(testUser)
        .expect(201);

      expect(registerRes.body.success).toBe(true);
      expect(registerRes.body.data).toHaveProperty("accessToken");
      expect(registerRes.body.data).toHaveProperty("refreshToken");
      accessToken = registerRes.body.data.accessToken;
      refreshToken = registerRes.body.data.refreshToken;

      // 2. Try to register duplicate (should fail)
      const duplicateRes = await request(testApp)
        .post("/api/auth/register")
        .send(testUser)
        .expect(409);
      expect(duplicateRes.body.success).toBe(false);

      // 3. Login
      const loginRes = await request(testApp)
        .post("/api/auth/login")
        .send({
          email: testUser.email,
          password: testUser.password,
        })
        .expect(200);

      expect(loginRes.body.success).toBe(true);
      expect(loginRes.body.data).toHaveProperty("accessToken");
      accessToken = loginRes.body.data.accessToken;
      refreshToken = loginRes.body.data.refreshToken;

      // 4. Get user profile
      const meRes = await request(testApp)
        .get("/api/auth/me")
        .set("Authorization", `Bearer ${accessToken}`)
        .expect(200);

      expect(meRes.body.success).toBe(true);
      expect(meRes.body.data.email).toBe(testUser.email);

      // 5. Refresh token
      const refreshRes = await request(testApp)
        .post("/api/auth/refresh")
        .send({ refreshToken })
        .expect(200);

      expect(refreshRes.body.success).toBe(true);
      refreshToken = refreshRes.body.data.refreshToken;

      // 6. Logout
      const logoutRes = await request(testApp)
        .post("/api/auth/logout")
        .set("Authorization", `Bearer ${accessToken}`)
        .send({ refreshToken })
        .expect(200);

      expect(logoutRes.body.success).toBe(true);
    });
  });

  describe("Validation Tests", () => {
    it("should reject invalid email", async () => {
      const res = await request(testApp)
        .post("/api/auth/register")
        .send({
          email: "invalid-email",
          password: "TestPassword123",
        })
        .expect(400);

      expect(res.body.success).toBe(false);
    });

    it("should reject weak password", async () => {
      const uniqueEmail = `weak-${Date.now()}-${Math.random().toString(36).substring(2, 7)}@example.com`;
      const res = await request(testApp)
        .post("/api/auth/register")
        .send({
          email: uniqueEmail,
          password: "weak",
        })
        .expect(400);

      expect(res.body.success).toBe(false);
    });

    it("should reject invalid credentials", async () => {
      const res = await request(testApp)
        .post("/api/auth/login")
        .send({
          email: testUser.email,
          password: "wrongpassword",
        })
        .expect(401);

      expect(res.body.success).toBe(false);
    });

    it("should reject non-existent user", async () => {
      const res = await request(testApp)
        .post("/api/auth/login")
        .send({
          email: "nonexistent@example.com",
          password: "TestPassword123",
        })
        .expect(401);

      expect(res.body.success).toBe(false);
    });

    it("should reject unauthenticated requests", async () => {
      const res = await request(testApp).get("/api/auth/me").expect(401);

      expect(res.body.success).toBe(false);
    });

    it("should reject invalid token", async () => {
      const res = await request(testApp)
        .get("/api/auth/me")
        .set("Authorization", "Bearer invalid-token")
        .expect(401);

      expect(res.body.success).toBe(false);
    });

    it("should reject invalid refresh token", async () => {
      const res = await request(testApp)
        .post("/api/auth/refresh")
        .send({ refreshToken: "invalid-token" })
        .expect(401);

      expect(res.body.success).toBe(false);
    });
  });
});
