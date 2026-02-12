# Database Schema Documentation

## Overview

This document describes the database schema for the Job Tracker application. The database uses PostgreSQL with Prisma ORM.

---

## Entity Relationship Diagram

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│      User       │────<│   Application    │>────│    Interview    │
├─────────────────┤     ├──────────────────┤     ├─────────────────┤
│ id (PK)         │     │ id (PK)          │     │ id (PK)         │
│ email           │     │ user_id (FK)     │     │ application_id  │
│ password_hash   │     │ company          │     │ type            │
│ name            │     │ position         │     │ scheduled_at    │
│ created_at      │     │ location         │     │ duration        │
│ updated_at      │     │ job_url          │     │ location        │
└─────────────────┘     │ status (enum)    │     │ notes           │
         │              │ applied_date     │     │ interviewer     │
         │              │ notes            │     │ status          │
         │              │ salary_range     │     └─────────────────┘
         │              │ created_at       │
         │              │ updated_at       │
         │              └──────────────────┘
         │                       │
         │              ┌────────┴────────┬──────────────┐
         │              │                 │              │
         ▼              ▼                 ▼              ▼
┌─────────────────┐  ┌─────────────┐  ┌──────────┐  ┌──────────┐
│   EmailAccount  │  │   Document  │  │ Contact  ││ ActivityLog│
├─────────────────┤  ├─────────────┤  ├──────────┤  ├──────────┤
│ id (PK)         │  │ id (PK)     │  │ id (PK)  │  │ id (PK)  │
│ user_id (FK)    │  │ user_id     │  │application│  │application│
│ email           │  │application_id│  │   _id    │  │   _id    │
│ forwarding_addr │  │ type (enum) │  │   name   │  │activity_type
│ is_active       │  │ file_name   │  │   email  │  │description│
│ created_at      │  │ file_path   │  │   phone  │  │created_at│
│ updated_at      │  │ file_size   │  │   role   │  └──────────┘
└─────────────────┘  │ created_at  │  │   notes  │
         │           └─────────────┘  └──────────┘
         │
         ▼
┌─────────────────┐
│  ParsedEmail    │
├─────────────────┤
│ id (PK)         │
│ email_account_id│
│ application_id  │
│ raw_email       │
│ parsed_data (JSON)│
│ parsing_status  │
│ parsing_error   │
│ parsed_at       │
│ created_at      │
└─────────────────┘

         │
         ▼
┌─────────────────┐
│    Reminder     │
├─────────────────┤
│ id (PK)         │
│ user_id (FK)    │
│ application_id  │
│ reminder_date   │
│ message         │
│ is_sent         │
│ sent_at         │
│ created_at      │
└─────────────────┘

         │
         ▼
┌─────────────────┐
│     Session     │
├─────────────────┤
│ id (PK)         │
│ user_id (FK)    │
│ token (unique)  │
│ expires_at      │
│ created_at      │
└─────────────────┘
```

---

## Models

### 1. User

Central entity representing application users.

| Field           | Type          | Description                |
| --------------- | ------------- | -------------------------- |
| `id`            | String (CUID) | Primary key                |
| `email`         | String        | Unique email address       |
| `password_hash` | String        | Bcrypt hashed password     |
| `name`          | String?       | Optional display name      |
| `created_at`    | DateTime      | Account creation timestamp |
| `updated_at`    | DateTime      | Last update timestamp      |

**Relationships:**

- Has many: `Application`, `Document`, `Reminder`, `EmailAccount`, `Session`

**Indexes:**

- `email` (unique)
- `created_at`

---

### 2. Session

JWT session tokens for authentication.

| Field        | Type          | Description         |
| ------------ | ------------- | ------------------- |
| `id`         | String (CUID) | Primary key         |
| `user_id`    | String        | Foreign key to User |
| `token`      | String        | Unique JWT token    |
| `expires_at` | DateTime      | Token expiration    |
| `created_at` | DateTime      | Token creation      |

**Relationships:**

- Belongs to: `User`

**Indexes:**

- `user_id`
- `token` (unique)
- `expires_at`

---

### 3. Application

Job applications tracked by users.

| Field          | Type              | Description                    |
| -------------- | ----------------- | ------------------------------ |
| `id`           | String (CUID)     | Primary key                    |
| `user_id`      | String            | Foreign key to User            |
| `company`      | String            | Company name                   |
| `position`     | String            | Job title/position             |
| `location`     | String?           | Job location (optional)        |
| `job_url`      | String?           | URL to job posting             |
| `status`       | ApplicationStatus | Current application status     |
| `applied_date` | DateTime          | When application was submitted |
| `notes`        | String?           | User notes                     |
| `salary_range` | String?           | Expected salary range          |
| `created_at`   | DateTime          | Record creation                |
| `updated_at`   | DateTime          | Last update                    |

**Status Enum:**

- `APPLIED` - Initial application submitted
- `PHONE_SCREEN` - Phone screen scheduled/completed
- `INTERVIEW` - Interview stage
- `TECHNICAL` - Technical interview/assessment
- `OFFER` - Offer received
- `REJECTED` - Application rejected
- `WITHDRAWN` - Application withdrawn
- `ACCEPTED` - Offer accepted

**Relationships:**

- Belongs to: `User`
- Has many: `Document`, `Interview`, `Contact`, `ActivityLog`, `Reminder`, `ParsedEmail`

**Indexes:**

- `user_id`
- `status`
- `applied_date`
- `user_id + status` (composite)
- `user_id + applied_date` (composite)
- `company`

---

### 4. Document

Files attached to applications (resumes, cover letters, etc.).

| Field            | Type          | Description                |
| ---------------- | ------------- | -------------------------- |
| `id`             | String (CUID) | Primary key                |
| `user_id`        | String        | Foreign key to User        |
| `application_id` | String?       | Optional FK to Application |
| `type`           | DocumentType  | Type of document           |
| `file_name`      | String        | Original file name         |
| `file_path`      | String        | Storage path               |
| `file_size`      | Int           | File size in bytes         |
| `created_at`     | DateTime      | Upload timestamp           |

**Type Enum:**

- `RESUME` - Candidate resume
- `COVER_LETTER` - Cover letter
- `PORTFOLIO` - Portfolio/work samples
- `OTHER` - Miscellaneous documents

**Relationships:**

- Belongs to: `User`, `Application` (optional)

**Indexes:**

- `user_id`
- `application_id`
- `user_id + type` (composite)
- `created_at`

---

### 5. Interview

Scheduled interviews for applications.

| Field              | Type            | Description                |
| ------------------ | --------------- | -------------------------- |
| `id`               | String (CUID)   | Primary key                |
| `application_id`   | String          | Foreign key to Application |
| `type`             | InterviewType   | Type of interview          |
| `scheduled_at`     | DateTime        | Interview date/time        |
| `duration`         | Int?            | Duration in minutes        |
| `location`         | String?         | Video link or address      |
| `notes`            | String?         | Interview notes            |
| `interviewer_name` | String?         | Interviewer name(s)        |
| `status`           | InterviewStatus | Interview status           |
| `created_at`       | DateTime        | Record creation            |
| `updated_at`       | DateTime        | Last update                |

**Type Enum:**

- `PHONE` - Phone interview
- `VIDEO` - Video/remote interview
- `ONSITE` - In-person interview
- `TECHNICAL` - Technical assessment
- `FINAL` - Final round interview

**Status Enum:**

- `SCHEDULED` - Interview scheduled
- `COMPLETED` - Interview completed
- `CANCELLED` - Interview cancelled
- `RESCHEDULED` - Interview rescheduled

**Relationships:**

- Belongs to: `Application`

**Indexes:**

- `application_id`
- `scheduled_at`
- `status`

---

### 6. Contact

People associated with job applications (recruiters, hiring managers).

| Field            | Type          | Description                            |
| ---------------- | ------------- | -------------------------------------- |
| `id`             | String (CUID) | Primary key                            |
| `application_id` | String        | Foreign key to Application             |
| `name`           | String        | Contact name                           |
| `email`          | String?       | Contact email                          |
| `phone`          | String?       | Contact phone                          |
| `role`           | String?       | Role (Recruiter, Hiring Manager, etc.) |
| `notes`          | String?       | Notes about contact                    |
| `created_at`     | DateTime      | Record creation                        |
| `updated_at`     | DateTime      | Last update                            |

**Relationships:**

- Belongs to: `Application`

**Indexes:**

- `application_id`
- `email`

---

### 7. ActivityLog

Audit trail of all activities on applications.

| Field            | Type          | Description                |
| ---------------- | ------------- | -------------------------- |
| `id`             | String (CUID) | Primary key                |
| `application_id` | String        | Foreign key to Application |
| `activity_type`  | ActivityType  | Type of activity           |
| `description`    | String        | Activity description       |
| `created_at`     | DateTime      | Activity timestamp         |

**Type Enum:**

- `STATUS_CHANGE` - Application status changed
- `INTERVIEW_SCHEDULED` - Interview scheduled
- `INTERVIEW_COMPLETED` - Interview completed
- `DOCUMENT_ADDED` - Document uploaded
- `CONTACT_ADDED` - Contact added
- `NOTE_ADDED` - Note added
- `REMINDER_CREATED` - Reminder created
- `EMAIL_PARSED` - Email parsed

**Relationships:**

- Belongs to: `Application`

**Indexes:**

- `application_id`
- `created_at`
- `application_id + created_at` (composite)

---

### 8. Reminder

User reminders for follow-ups and deadlines.

| Field            | Type          | Description                |
| ---------------- | ------------- | -------------------------- |
| `id`             | String (CUID) | Primary key                |
| `user_id`        | String        | Foreign key to User        |
| `application_id` | String?       | Optional FK to Application |
| `reminder_date`  | DateTime      | When to remind             |
| `message`        | String        | Reminder message           |
| `is_sent`        | Boolean       | Whether reminder was sent  |
| `sent_at`        | DateTime?     | When reminder was sent     |
| `created_at`     | DateTime      | Record creation            |

**Relationships:**

- Belongs to: `User`, `Application` (optional)

**Indexes:**

- `user_id`
- `application_id`
- `reminder_date`
- `is_sent`
- `user_id + is_sent` (composite)
- `reminder_date + is_sent` (composite)

---

### 9. EmailAccount

Email integration for automatic application tracking.

| Field                | Type          | Description                   |
| -------------------- | ------------- | ----------------------------- |
| `id`                 | String (CUID) | Primary key                   |
| `user_id`            | String        | Foreign key to User           |
| `email`              | String        | User's email address          |
| `forwarding_address` | String        | Unique forwarding address     |
| `is_active`          | Boolean       | Whether integration is active |
| `created_at`         | DateTime      | Record creation               |
| `updated_at`         | DateTime      | Last update                   |

**Relationships:**

- Belongs to: `User`
- Has many: `ParsedEmail`

**Indexes:**

- `user_id`
- `forwarding_address` (unique)
- `is_active`

---

### 10. ParsedEmail

Emails parsed for application data extraction.

| Field              | Type          | Description                        |
| ------------------ | ------------- | ---------------------------------- |
| `id`               | String (CUID) | Primary key                        |
| `email_account_id` | String        | Foreign key to EmailAccount        |
| `application_id`   | String?       | Optional FK to created Application |
| `raw_email`        | String        | Raw email content                  |
| `parsed_data`      | Json?         | Extracted data (JSON)              |
| `parsing_status`   | ParsingStatus | Current parsing status             |
| `parsing_error`    | String?       | Error message if failed            |
| `parsed_at`        | DateTime?     | When parsing completed             |
| `created_at`       | DateTime      | When email received                |

**Status Enum:**

- `PENDING` - Waiting to be parsed
- `PROCESSING` - Currently parsing
- `SUCCESS` - Successfully parsed
- `FAILED` - Parsing failed
- `MANUAL_REVIEW` - Needs manual review

**Relationships:**

- Belongs to: `EmailAccount`, `Application` (optional)

**Indexes:**

- `email_account_id`
- `application_id`
- `parsing_status`
- `created_at`
- `parsing_status + created_at` (composite)

---

## Database Indexes Summary

### Performance Indexes

All indexes are designed to optimize the most common query patterns:

1. **User-based queries**: Most queries filter by `user_id`
2. **Status filtering**: Dashboard views filter by application status
3. **Date ranges**: Timeline and analytics need date filtering
4. **Email lookups**: Authentication and email parsing need fast lookups
5. **Reminder processing**: Reminder service queries by date and sent status

### Composite Indexes

- `Application.user_id + status` - Dashboard filtering
- `Application.user_id + applied_date` - Timeline sorting
- `ActivityLog.application_id + created_at` - Activity timeline
- `Reminder.user_id + is_sent` - User's pending reminders
- `Reminder.reminder_date + is_sent` - Daily reminder processing
- `ParsedEmail.parsing_status + created_at` - Email processing queue

---

## Data Retention & Archival

### Automatic Cleanup (Future Implementation)

1. **Old Sessions**: Expired sessions cleaned up periodically
2. **Sent Reminders**: Reminders older than 1 year can be archived
3. **Parsed Emails**: Raw emails can be purged after 90 days (keep parsed_data)
4. **Activity Logs**: Logs older than 2 years can be archived

### Soft Deletes

Currently not implemented. Consider adding `deleted_at` fields for:

- Applications
- Documents
- Contacts

This would allow users to restore accidentally deleted data.

---

## Security Considerations

1. **Password Hashing**: Passwords stored with bcrypt (10 rounds)
2. **Token Storage**: JWT tokens hashed before storage
3. **File Paths**: Document paths don't expose user IDs directly
4. **Email Content**: Raw emails stored securely, access logged
5. **PII Handling**: Contact information encrypted at rest (production)

---

## Migration History

| Migration          | Date       | Description                    |
| ------------------ | ---------- | ------------------------------ |
| `init`             | 2025-02-12 | Initial schema with User model |
| `phase_1_complete` | 2025-02-12 | Added all Phase 1 entities     |

---

## Seed Data

The seed script creates:

- 2 test users
- 5 sample applications (various statuses)
- 3 documents
- 2 interviews
- 3 contacts
- 3 reminders
- 1 email account
- Activity logs for all actions

**Test Credentials:**

- Email: `test@example.com`
- Password: `password123`

---

## Prisma Client Usage

```typescript
import { prisma } from "@repo/database";

// Example: Get user's applications with related data
const applications = await prisma.application.findMany({
  where: { user_id: userId },
  include: {
    interviews: true,
    contacts: true,
    documents: true,
    activityLogs: {
      orderBy: { created_at: "desc" },
      take: 10,
    },
  },
  orderBy: { applied_date: "desc" },
});

// Example: Create application with activity log
const application = await prisma.application.create({
  data: {
    user_id: userId,
    company: "Google",
    position: "Software Engineer",
    status: ApplicationStatus.APPLIED,
    activityLogs: {
      create: {
        activity_type: ActivityType.STATUS_CHANGE,
        description: "Application created",
      },
    },
  },
});
```
