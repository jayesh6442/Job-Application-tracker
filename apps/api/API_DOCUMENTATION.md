# Job Tracker API Documentation

## Overview

The Job Tracker API is a RESTful API built with Express.js and TypeScript for tracking job applications, interviews, and contacts.

**Base URL:** `http://localhost:3001/api`

## Authentication

The API uses JWT tokens for authentication. Include the token in the Authorization header:

```
Authorization: Bearer <access_token>
```

### Token Types

- **Access Token**: Valid for 15 minutes, used for all API requests
- **Refresh Token**: Valid for 7 days, used to get new access tokens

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

## Endpoints

### Authentication

#### POST /auth/register

Register a new user.

**Request Body:**

```json
{
  "email": "user@example.com",
  "password": "Password123",
  "name": "John Doe"
}
```

**Response:**

```json
{
  "success": true,
  "data": {
    "user": {
      "id": "user-id",
      "email": "user@example.com",
      "name": "John Doe"
    },
    "accessToken": "jwt-access-token",
    "refreshToken": "jwt-refresh-token"
  }
}
```

#### POST /auth/login

Login existing user.

**Request Body:**

```json
{
  "email": "user@example.com",
  "password": "Password123"
}
```

#### POST /auth/refresh

Refresh access token.

**Request Body:**

```json
{
  "refreshToken": "jwt-refresh-token"
}
```

#### POST /auth/logout

Logout user.

**Request Body:**

```json
{
  "refreshToken": "jwt-refresh-token"
}
```

#### GET /auth/me

Get current user profile.

**Headers:**

```
Authorization: Bearer <access_token>
```

### Applications

#### POST /applications

Create a new job application.

**Headers:**

```
Authorization: Bearer <access_token>
```

**Request Body:**

```json
{
  "company": "Google",
  "position": "Software Engineer",
  "location": "Mountain View, CA",
  "status": "APPLIED",
  "notes": "Applied through referral",
  "salaryRange": "$100k - $150k"
}
```

**Status Options:** `APPLIED`, `PHONE_SCREEN`, `INTERVIEW`, `TECHNICAL`, `OFFER`, `REJECTED`, `WITHDRAWN`, `ACCEPTED`

#### GET /applications

Get all applications with filtering and pagination.

**Query Parameters:**

- `status` - Filter by status (comma-separated for multiple)
- `search` - Search in company or position
- `fromDate` - Filter from date (YYYY-MM-DD)
- `toDate` - Filter to date (YYYY-MM-DD)
- `sortBy` - Sort field: `applied_date`, `company`, `position`, `status`
- `sortOrder` - `asc` or `desc`
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 20, max: 100)

**Example:**

```
GET /api/applications?status=APPLIED,INTERVIEW&search=Google&page=1&limit=10
```

#### GET /applications/:id

Get a single application by ID.

#### PATCH /applications/:id

Update an application.

#### DELETE /applications/:id

Delete an application.

#### GET /applications/stats

Get application statistics.

### Interviews

#### POST /applications/:applicationId/interviews

Schedule an interview.

**Request Body:**

```json
{
  "type": "PHONE",
  "scheduledAt": "2026-03-01T14:00:00Z",
  "duration": 60,
  "location": "Zoom",
  "interviewerName": "John Smith",
  "notes": "Technical interview"
}
```

**Type Options:** `PHONE`, `VIDEO`, `ONSITE`, `TECHNICAL`, `FINAL`

#### GET /applications/:applicationId/interviews

List all interviews for an application.

#### GET /interviews/upcoming

Get upcoming interviews for the user.

**Query Parameters:**

- `days` - Number of days to look ahead (default: 7)

#### PATCH /interviews/:id

Update an interview.

#### DELETE /interviews/:id

Delete an interview.

### Contacts

#### POST /applications/:applicationId/contacts

Add a contact to an application.

**Request Body:**

```json
{
  "name": "Jane Doe",
  "email": "jane@company.com",
  "phone": "+1-555-0123",
  "role": "Recruiter",
  "notes": "Very responsive"
}
```

#### GET /applications/:applicationId/contacts

List contacts for an application.

#### GET /contacts

List all contacts for the user.

#### PATCH /contacts/:id

Update a contact.

#### DELETE /contacts/:id

Delete a contact.

### Reminders

#### POST /applications/:applicationId/reminders

Create a reminder.

**Request Body:**

```json
{
  "reminderDate": "2026-03-01T09:00:00Z",
  "message": "Follow up with recruiter"
}
```

#### GET /reminders

List all reminders for the user.

**Query Parameters:**

- `status` - `pending` or `sent`

#### GET /reminders/pending/count

Get count of pending reminders.

#### PATCH /reminders/:id

Update a reminder.

#### DELETE /reminders/:id

Delete a reminder.

### Email Integration

#### POST /email-accounts

Create an email account with forwarding address.

#### GET /email-accounts/my-account

Get email account details.

#### GET /email-accounts/parsed-emails

List parsed emails.

#### POST /email-accounts/parsed-emails/:id/process

Process a parsed email manually.

**Request Body:**

```json
{
  "action": "create",
  "applicationData": {
    "company": "Company Name",
    "position": "Position Title",
    "location": "Location",
    "status": "APPLIED"
  }
}
```

### Analytics

#### GET /analytics/response-rate

Get response rate analytics.

**Query Parameters:**

- `fromDate` - Start date
- `toDate` - End date

#### GET /analytics/funnel

Get funnel conversion rates.

## Error Codes

| Code                        | Description                             |
| --------------------------- | --------------------------------------- |
| `UNAUTHORIZED`              | Invalid or missing authentication token |
| `VALIDATION_ERROR`          | Invalid request data                    |
| `NOT_FOUND`                 | Resource not found                      |
| `DUPLICATE_ENTRY`           | Resource already exists                 |
| `INVALID_CREDENTIALS`       | Invalid email or password               |
| `INVALID_STATUS_TRANSITION` | Cannot transition to that status        |
| `RATE_LIMIT_EXCEEDED`       | Too many requests                       |
| `INTERNAL_ERROR`            | Server error                            |

## Rate Limiting

- General endpoints: 100 requests per 15 minutes
- Auth endpoints: 5 attempts per 15 minutes

## Testing

### Run Tests

```bash
# All tests
npm test

# Unit tests only
npm run test:unit

# Integration tests only
npm run test:integration

# E2E tests only
npm run test:e2e

# With coverage
npm run test:coverage

# Watch mode
npm run test:watch
```

### Test Coverage

- Target: 70% minimum coverage
- Reports generated in `coverage/` directory

## API Documentation (Swagger)

Interactive API documentation is available at:

```
http://localhost:3001/api-docs
```

## Webhooks

### Email Webhook

Endpoint for receiving emails from email providers:

```
POST /api/webhooks/email/incoming
```

**Request Body:**

```json
{
  "to": "jobs+user@jobtracker.com",
  "from": "careers@company.com",
  "subject": "Application Received",
  "text": "Email body text",
  "html": "<p>Email body HTML</p>"
}
```

## Support

For issues and questions, please refer to the project README or create an issue in the repository.
