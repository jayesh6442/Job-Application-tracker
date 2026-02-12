import "dotenv/config"; import { prisma } from "./client";
import {
  ApplicationStatus,
  InterviewType,
  InterviewStatus,
  DocumentType,
  ActivityType,
  Reminder,
} from "../generated/client";
import bcrypt from "bcryptjs";

const DEFAULT_USERS = [
  {
    email: "test@example.com",
    password: "password123",
    name: "Test User",
  },
  {
    email: "demo@example.com",
    password: "demo123",
    name: "Demo User",
  },
];

const SAMPLE_APPLICATIONS = [
  {
    company: "Google",
    position: "Senior Software Engineer",
    location: "Mountain View, CA",
    job_url: "https://careers.google.com/jobs/123",
    status: ApplicationStatus.INTERVIEW,
    applied_date: new Date("2025-01-15"),
    notes: "Applied through referral from friend",
    salary_range: "$150,000 - $200,000",
  },
  {
    company: "Meta",
    position: "Frontend Developer",
    location: "Menlo Park, CA (Remote)",
    job_url: "https://meta.com/careers/456",
    status: ApplicationStatus.APPLIED,
    applied_date: new Date("2025-01-20"),
    notes: "Great culture fit, values align",
    salary_range: "$140,000 - $180,000",
  },
  {
    company: "Netflix",
    position: "Full Stack Engineer",
    location: "Los Gatos, CA",
    job_url: "https://jobs.netflix.com/789",
    status: ApplicationStatus.OFFER,
    applied_date: new Date("2024-12-10"),
    notes: "Received verbal offer, waiting for written",
    salary_range: "$160,000 - $220,000",
  },
  {
    company: "Amazon",
    position: "SDE II",
    location: "Seattle, WA",
    job_url: "https://amazon.jobs/101",
    status: ApplicationStatus.REJECTED,
    applied_date: new Date("2024-11-05"),
    notes: "Rejected after onsite, looking for feedback",
    salary_range: "$130,000 - $170,000",
  },
  {
    company: "Microsoft",
    position: "Software Engineer",
    location: "Redmond, WA",
    job_url: "https://careers.microsoft.com/102",
    status: ApplicationStatus.TECHNICAL,
    applied_date: new Date("2025-01-25"),
    notes: "Technical interview scheduled for next week",
    salary_range: "$140,000 - $190,000",
  },
];

const SAMPLE_DOCUMENTS = [
  { type: DocumentType.RESUME, file_name: "resume.pdf", file_size: 102400 },
  {
    type: DocumentType.COVER_LETTER,
    file_name: "cover_letter.pdf",
    file_size: 51200,
  },
  {
    type: DocumentType.PORTFOLIO,
    file_name: "portfolio.pdf",
    file_size: 204800,
  },
];

const SAMPLE_INTERVIEWS = [
  {
    type: InterviewType.PHONE,
    scheduled_at: new Date("2025-02-10T14:00:00Z"),
    duration: 30,
    location: "Phone call",
    notes: "Initial screening with recruiter",
    interviewer_name: "Sarah Johnson",
    status: InterviewStatus.COMPLETED,
  },
  {
    type: InterviewType.VIDEO,
    scheduled_at: new Date("2025-02-15T16:00:00Z"),
    duration: 60,
    location: "Zoom meeting",
    notes: "Technical interview with hiring manager",
    interviewer_name: "Michael Chen",
    status: InterviewStatus.SCHEDULED,
  },
  {
    type: InterviewType.ONSITE,
    scheduled_at: new Date("2025-02-20T10:00:00Z"),
    duration: 240,
    location: "Google HQ - Mountain View",
    notes: "Full day onsite interviews",
    interviewer_name: "Multiple interviewers",
    status: InterviewStatus.SCHEDULED,
  },
];

const SAMPLE_CONTACTS = [
  {
    name: "Sarah Johnson",
    email: "sarah.j@google.com",
    role: "Recruiter",
    phone: "+1-555-0101",
  },
  {
    name: "Michael Chen",
    email: "michael.c@google.com",
    role: "Hiring Manager",
    phone: "+1-555-0102",
  },
  {
    name: "Emily Rodriguez",
    email: "emily.r@meta.com",
    role: "Recruiter",
    phone: "+1-555-0103",
  },
];

const SAMPLE_REMINDERS = [
  {
    reminder_date: new Date("2025-02-13T09:00:00Z"),
    message: "Send follow-up email to Google recruiter",
    is_sent: false,
  },
  {
    reminder_date: new Date("2025-02-14T09:00:00Z"),
    message: "Prepare for technical interview with Meta",
    is_sent: false,
  },
  {
    reminder_date: new Date("2025-01-10T09:00:00Z"),
    message: "Review Netflix offer details",
    is_sent: true,
    sent_at: new Date("2025-01-10T09:05:00Z"),
  },
];

async function seed() {
  console.log("🌱 Starting database seed...\n");

  try {
    // Clean existing data
    console.log("🧹 Cleaning existing data...");
    await prisma.parsedEmail.deleteMany();
    await prisma.emailAccount.deleteMany();
    await prisma.reminder.deleteMany();
    await prisma.activityLog.deleteMany();
    await prisma.contact.deleteMany();
    await prisma.interview.deleteMany();
    await prisma.document.deleteMany();
    await prisma.application.deleteMany();
    await prisma.session.deleteMany();
    await prisma.user.deleteMany();
    console.log("✅ Cleaned existing data\n");

    // Create users
    console.log("👤 Creating users...");
    const users = [];
    for (const userData of DEFAULT_USERS) {
      const hashedPassword = await bcrypt.hash(userData.password, 10);
      const user = await prisma.user.create({
        data: {
          email: userData.email,
          password_hash: hashedPassword,
          name: userData.name,
        },
      });
      users.push(user);
      console.log(`  ✅ Created user: ${user.email}`);
    }
    console.log();

    // Create applications with related data for the first user
    console.log("💼 Creating applications...");
    const firstUser = users[0];

    for (let i = 0; i < SAMPLE_APPLICATIONS.length; i++) {
      const appData = SAMPLE_APPLICATIONS[i];

      const application = await prisma.application.create({
        data: {
          user_id: firstUser.id,
          ...appData,
        },
      });
      console.log(
        `  ✅ Created application: ${application.company} - ${application.position}`,
      );

      // Create activity log for application creation
      await prisma.activityLog.create({
        data: {
          application_id: application.id,
          activity_type: ActivityType.STATUS_CHANGE,
          description: `Application created with status: ${appData.status}`,
        },
      });

      // Add documents to first 3 applications
      if (i < 3) {
        const docData = SAMPLE_DOCUMENTS[i % SAMPLE_DOCUMENTS.length];
        const document = await prisma.document.create({
          data: {
            user_id: firstUser.id,
            application_id: application.id,
            file_path: `/uploads/${firstUser.id}/${docData.file_name}`,
            ...docData,
          },
        });
        console.log(`     📄 Added document: ${document.file_name}`);

        await prisma.activityLog.create({
          data: {
            application_id: application.id,
            activity_type: ActivityType.DOCUMENT_ADDED,
            description: `Added ${docData.type.toLowerCase().replace("_", " ")}: ${docData.file_name}`,
          },
        });
      }

      // Add interviews to first 2 applications
      if (i < 2) {
        const interviewData = SAMPLE_INTERVIEWS[i];
        const interview = await prisma.interview.create({
          data: {
            application_id: application.id,
            ...interviewData,
          },
        });
        console.log(
          `     🎯 Added interview: ${interview.type} on ${interview.scheduled_at.toDateString()}`,
        );

        await prisma.activityLog.create({
          data: {
            application_id: application.id,
            activity_type: ActivityType.INTERVIEW_SCHEDULED,
            description: `Scheduled ${interview.type.toLowerCase()} interview with ${interview.interviewer_name}`,
          },
        });
      }

      // Add contacts to first 3 applications
      if (i < 3) {
        const contactData = SAMPLE_CONTACTS[i % SAMPLE_CONTACTS.length];
        const contact = await prisma.contact.create({
          data: {
            application_id: application.id,
            ...contactData,
          },
        });
        console.log(`     👤 Added contact: ${contact.name} (${contact.role})`);

        await prisma.activityLog.create({
          data: {
            application_id: application.id,
            activity_type: ActivityType.CONTACT_ADDED,
            description: `Added contact: ${contact.name} (${contact.role})`,
          },
        });
      }

      // Add reminders to first 3 applications
      if (i < 3) {
        const reminderData = SAMPLE_REMINDERS[i];
        const reminder = await prisma.reminder.create({
          data: {
            user_id: firstUser.id,
            application_id: application.id,
            ...reminderData,
          },
        });
        console.log(
          `     ⏰ Added reminder: ${reminder.message.substring(0, 40)}...`,
        );

        await prisma.activityLog.create({
          data: {
            application_id: application.id,
            activity_type: ActivityType.REMINDER_CREATED,
            description: `Created reminder: ${reminder.message.substring(0, 50)}`,
          },
        });
      }

      console.log();
    }

    // Create email account for first user
    console.log("📧 Creating email account...");
    const emailAccount = await prisma.emailAccount.create({
      data: {
        user_id: firstUser.id,
        email: firstUser.email,
        forwarding_address: `jobs+${firstUser.id}@jobtracker.com`,
        is_active: true,
      },
    });
    console.log(
      `  ✅ Created email account: ${emailAccount.forwarding_address}\n`,
    );

    console.log("🎉 Database seed completed successfully!");
    console.log("\n📊 Summary:");
    console.log(`  • Users: ${DEFAULT_USERS.length}`);
    console.log(`  • Applications: ${SAMPLE_APPLICATIONS.length}`);
    console.log(`  • Documents: ${3}`);
    console.log(`  • Interviews: ${2}`);
    console.log(`  • Contacts: ${3}`);
    console.log(`  • Reminders: ${3}`);
    console.log(`  • Email Accounts: ${1}`);
    console.log("\n🔑 Test Credentials:");
    console.log(`  • Email: ${DEFAULT_USERS[0].email}`);
    console.log(`  • Password: ${DEFAULT_USERS[0].password}`);
  } catch (error) {
    console.error("\n❌ Seed failed:", error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

seed();
