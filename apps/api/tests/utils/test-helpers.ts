import request from "supertest";
import app from "../../src/app";
import { generateTokens } from "../../src/utils/auth";

export const testApp = app;

export const createTestUser = async (
  email: string,
  password: string,
  name?: string,
) => {
  const response = await request(testApp).post("/api/auth/register").send({
    email,
    password,
    name,
  });

  return response.body;
};

export const loginTestUser = async (email: string, password: string) => {
  const response = await request(testApp).post("/api/auth/login").send({
    email,
    password,
  });

  return response.body;
};

export const getAuthHeader = (token: string) => ({
  Authorization: `Bearer ${token}`,
});

export const createTestApplication = async (token: string, data: any) => {
  const response = await request(testApp)
    .post("/api/applications")
    .set(getAuthHeader(token))
    .send(data);

  return response.body;
};

export const cleanupTestData = async () => {
  // This would clean up test data from the database
  // Implementation depends on your test database setup
};
