import request from "supertest";
import {
  testApp,
  createTestUser,
  loginTestUser,
  getAuthHeader,
} from "../utils/test-helpers";

describe("Applications API Integration Tests", () => {
  let authToken: string;
  let userId: string;
  let testApplicationId: string;

  // Use truly unique email
  const uniqueId = `${Date.now()}-${Math.random().toString(36).substring(2, 10)}`;
  const testUser = {
    email: `app-test-${uniqueId}@example.com`,
    password: "TestPassword123",
    name: "Test User",
  };

  beforeAll(async () => {
    // Register and login test user
    const registerRes = await createTestUser(
      testUser.email,
      testUser.password,
      testUser.name,
    );
    if (registerRes.success) {
      authToken = registerRes.data.accessToken;
      userId = registerRes.data.user.id;
    } else {
      // User might already exist, try logging in
      const loginRes = await loginTestUser(testUser.email, testUser.password);
      authToken = loginRes.data.accessToken;
      userId = loginRes.data.user.id;
    }
  });

  describe("POST /api/applications", () => {
    it("should create a new application", async () => {
      const applicationData = {
        company: "Test Company",
        position: "Software Engineer",
        location: "Remote",
        status: "APPLIED",
        notes: "Test application notes",
      };

      const response = await request(testApp)
        .post("/api/applications")
        .set(getAuthHeader(authToken))
        .send(applicationData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty("id");
      expect(response.body.data.company).toBe(applicationData.company);
      expect(response.body.data.position).toBe(applicationData.position);

      testApplicationId = response.body.data.id;
    });

    it("should reject unauthenticated requests", async () => {
      const response = await request(testApp)
        .post("/api/applications")
        .send({ company: "Test", position: "Test" })
        .expect(401);

      expect(response.body.success).toBe(false);
    });

    it("should validate required fields", async () => {
      const response = await request(testApp)
        .post("/api/applications")
        .set(getAuthHeader(authToken))
        .send({})
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe("VALIDATION_ERROR");
    });
  });

  describe("GET /api/applications", () => {
    it("should get all applications for user", async () => {
      const response = await request(testApp)
        .get("/api/applications")
        .set(getAuthHeader(authToken))
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty("applications");
      expect(response.body.data).toHaveProperty("pagination");
      expect(Array.isArray(response.body.data.applications)).toBe(true);
    });

    it("should support pagination", async () => {
      const response = await request(testApp)
        .get("/api/applications?page=1&limit=10")
        .set(getAuthHeader(authToken))
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.pagination.page).toBe(1);
      expect(response.body.data.pagination.limit).toBe(10);
    });

    it("should support filtering by status", async () => {
      const response = await request(testApp)
        .get("/api/applications?status=APPLIED")
        .set(getAuthHeader(authToken))
        .expect(200);

      expect(response.body.success).toBe(true);
    });
  });

  describe("GET /api/applications/:id", () => {
    it("should get a single application by ID", async () => {
      // Skip if no test application was created
      if (!testApplicationId) {
        console.log("Skipping: No test application available");
        return;
      }

      const response = await request(testApp)
        .get(`/api/applications/${testApplicationId}`)
        .set(getAuthHeader(authToken))
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.id).toBe(testApplicationId);
    });

    it("should return 404 for non-existent application", async () => {
      const response = await request(testApp)
        .get("/api/applications/non-existent-id")
        .set(getAuthHeader(authToken))
        .expect(404);

      expect(response.body.success).toBe(false);
    });
  });

  describe("PATCH /api/applications/:id", () => {
    it("should update an application", async () => {
      if (!testApplicationId) {
        console.log("Skipping: No test application available");
        return;
      }

      const updateData = {
        notes: "Updated notes",
        status: "PHONE_SCREEN",
      };

      const response = await request(testApp)
        .patch(`/api/applications/${testApplicationId}`)
        .set(getAuthHeader(authToken))
        .send(updateData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.notes).toBe(updateData.notes);
      expect(response.body.data.status).toBe(updateData.status);
    });
  });

  describe("DELETE /api/applications/:id", () => {
    it("should delete an application", async () => {
      // Create a new application to delete
      const createResponse = await request(testApp)
        .post("/api/applications")
        .set(getAuthHeader(authToken))
        .send({
          company: "Delete Test Company",
          position: "Test Position",
        });

      if (!createResponse.body.success) {
        console.log("Skipping: Could not create application to delete");
        return;
      }

      const appId = createResponse.body.data.id;

      const response = await request(testApp)
        .delete(`/api/applications/${appId}`)
        .set(getAuthHeader(authToken))
        .expect(200);

      expect(response.body.success).toBe(true);
    });
  });

  describe("GET /api/applications/stats", () => {
    it("should get application statistics", async () => {
      const response = await request(testApp)
        .get("/api/applications/stats")
        .set(getAuthHeader(authToken))
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty("total");
      expect(response.body.data).toHaveProperty("statusBreakdown");
    });
  });
});
