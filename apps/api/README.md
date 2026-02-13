# Job Tracker API

REST API for the Job Tracker application built with Express.js and TypeScript.

## Features

- **Authentication**: JWT-based auth with access and refresh tokens
- **Security**: Helmet, CORS, rate limiting
- **Validation**: Zod schema validation
- **Documentation**: Swagger/OpenAPI documentation
- **Error Handling**: Centralized error handling with custom AppError class

## Authentication Endpoints

### POST /api/auth/register

Register a new user

```json
{
  "email": "user@example.com",
  "password": "Password123",
  "name": "John Doe"
}
```

### POST /api/auth/login

Login existing user

```json
{
  "email": "user@example.com",
  "password": "Password123"
}
```

### POST /api/auth/logout

Logout user (requires authentication)

```json
{
  "refreshToken": "..."
}
```

### POST /api/auth/refresh

Refresh access token

```json
{
  "refreshToken": "..."
}
```

### GET /api/auth/me

Get current user (requires authentication)

### PATCH /api/auth/profile

Update user profile (requires authentication)

```json
{
  "name": "Jane Doe",
  "email": "jane@example.com"
}
```

### POST /api/auth/change-password

Change password (requires authentication)

```json
{
  "currentPassword": "oldpassword",
  "newPassword": "NewPassword123"
}
```

## Environment Variables

```env
PORT=3001
NODE_ENV=development
DATABASE_URL="postgresql://user:password@localhost:5432/jobtracker?schema=public"
JWT_SECRET="your-super-secret-jwt-key"
JWT_REFRESH_SECRET="your-super-secret-refresh-key"
JWT_EXPIRES_IN="15m"
JWT_REFRESH_EXPIRES_IN="7d"
CORS_ORIGIN="http://localhost:3000"
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

## Development

```bash
# Start development server
bun run dev

# Build for production
bun run build

# Start production server
bun run start

# Run linting
bun run lint
```

## Testing

The API includes comprehensive test suites:

### Test Types

- **Unit Tests**: Test individual functions and utilities
- **Integration Tests**: Test API endpoints with database
- **E2E Tests**: Test complete user workflows

### Run Tests

```bash
# Run all tests
bun run test

# Run unit tests only
bun run test:unit

# Run integration tests only
bun run test:integration

# Run E2E tests only
bun run test:e2e

# Run tests with coverage report
bun run test:coverage

# Run tests in watch mode
bun run test:watch
```

### Test Coverage

- **Target**: 70% minimum coverage
- **Reports**: Generated in `coverage/` directory
- **View**: Open `coverage/lcov-report/index.html` in browser

### Test Structure

```
tests/
├── unit/           # Unit tests
│   ├── auth.utils.test.ts
│   └── validation.test.ts
├── integration/    # Integration tests
│   ├── auth.test.ts
│   └── applications.test.ts
├── e2e/           # End-to-end tests
│   └── user-flow.test.ts
├── utils/         # Test utilities
│   └── test-helpers.ts
└── setup.ts       # Test setup
```

### Writing Tests

**Unit Test Example:**

```typescript
import { hashPassword, comparePassword } from "../src/utils/auth";

describe("Auth Utils", () => {
  it("should hash password correctly", async () => {
    const password = "TestPassword123";
    const hashed = await hashPassword(password);
    expect(hashed).not.toBe(password);
  });
});
```

**Integration Test Example:**

```typescript
import request from "supertest";
import { testApp } from "../utils/test-helpers";

describe("Applications API", () => {
  it("should create application", async () => {
    const response = await request(testApp)
      .post("/api/applications")
      .set("Authorization", `Bearer ${token}`)
      .send({ company: "Google", position: "Engineer" })
      .expect(201);

    expect(response.body.success).toBe(true);
  });
});
```

## API Documentation

When the server is running, visit:

- Swagger UI: http://localhost:3001/api-docs
- Health Check: http://localhost:3001/health

## Response Format

All responses follow a consistent format:

### Success Response

```json
{
  "success": true,
  "data": { ... },
  "message": "Optional success message"
}
```

### Error Response

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Error description",
    "details": { ... }
  }
}
```

## Authentication

The API uses JWT tokens for authentication:

1. **Access Token**: Short-lived (15 minutes), sent in Authorization header
2. **Refresh Token**: Long-lived (7 days), stored in database, used to get new access tokens

Include the access token in requests:

```
Authorization: Bearer <access_token>
```

## Rate Limiting

- General endpoints: 100 requests per 15 minutes
- Auth endpoints: 5 attempts per 15 minutes (resets on success)
