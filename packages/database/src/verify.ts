import "dotenv/config";
import { prisma } from "./client";

async function verifySchema() {
  console.log("🔍 Verifying database schema...\n");

  try {
    // Test 1: Count all entities
    console.log("📊 Entity Counts:");
    const userCount = await prisma.user.count();
    const applicationCount = await prisma.application.count();
    const documentCount = await prisma.document.count();
    const interviewCount = await prisma.interview.count();
    const contactCount = await prisma.contact.count();
    const activityLogCount = await prisma.activityLog.count();
    const reminderCount = await prisma.reminder.count();
    const emailAccountCount = await prisma.emailAccount.count();
    const parsedEmailCount = await prisma.parsedEmail.count();
    const sessionCount = await prisma.session.count();

    console.log(`  ✅ Users: ${userCount}`);
    console.log(`  ✅ Applications: ${applicationCount}`);
    console.log(`  ✅ Documents: ${documentCount}`);
    console.log(`  ✅ Interviews: ${interviewCount}`);
    console.log(`  ✅ Contacts: ${contactCount}`);
    console.log(`  ✅ Activity Logs: ${activityLogCount}`);
    console.log(`  ✅ Reminders: ${reminderCount}`);
    console.log(`  ✅ Email Accounts: ${emailAccountCount}`);
    console.log(`  ✅ Parsed Emails: ${parsedEmailCount}`);
    console.log(`  ✅ Sessions: ${sessionCount}`);

    // Test 2: Verify relationships
    console.log("\n🔗 Testing Relationships:");

    // Get first user with all relations
    const userWithData = await prisma.user.findFirst({
      include: {
        applications: {
          include: {
            interviews: true,
            contacts: true,
            documents: true,
            activityLogs: true,
            reminders: true,
          },
        },
        reminders: true,
        emailAccounts: true,
      },
    });

    if (userWithData) {
      console.log(`  ✅ User ${userWithData.email} loaded with:`);
      console.log(`     - ${userWithData.applications.length} applications`);
      console.log(`     - ${userWithData.reminders.length} reminders`);
      console.log(`     - ${userWithData.emailAccounts.length} email accounts`);

      // Check nested relations
      const totalInterviews = userWithData.applications.reduce(
        (sum, app) => sum + app.interviews.length,
        0,
      );
      const totalContacts = userWithData.applications.reduce(
        (sum, app) => sum + app.contacts.length,
        0,
      );
      const totalDocuments = userWithData.applications.reduce(
        (sum, app) => sum + app.documents.length,
        0,
      );

      console.log(`     - ${totalInterviews} interviews (across all apps)`);
      console.log(`     - ${totalContacts} contacts (across all apps)`);
      console.log(`     - ${totalDocuments} documents (across all apps)`);
    }

    // Test 3: Verify enums
    console.log("\n📋 Testing Enums:");
    const appWithEnum = await prisma.application.findFirst({
      select: { status: true },
    });
    if (appWithEnum) {
      console.log(`  ✅ ApplicationStatus enum: ${appWithEnum.status}`);
    }

    const interviewWithEnum = await prisma.interview.findFirst({
      select: { type: true, status: true },
    });
    if (interviewWithEnum) {
      console.log(`  ✅ InterviewType enum: ${interviewWithEnum.type}`);
      console.log(`  ✅ InterviewStatus enum: ${interviewWithEnum.status}`);
    }

    const docWithEnum = await prisma.document.findFirst({
      select: { type: true },
    });
    if (docWithEnum) {
      console.log(`  ✅ DocumentType enum: ${docWithEnum.type}`);
    }

    const activityWithEnum = await prisma.activityLog.findFirst({
      select: { activity_type: true },
    });
    if (activityWithEnum) {
      console.log(`  ✅ ActivityType enum: ${activityWithEnum.activity_type}`);
    }

    // Test 4: Test complex query (dashboard stats)
    console.log("\n📈 Testing Analytics Query:");
    const statusCounts = await prisma.application.groupBy({
      by: ["status"],
      where: { user_id: userWithData?.id },
      _count: { status: true },
    });
    console.log("  ✅ Application counts by status:");
    statusCounts.forEach((item) => {
      console.log(`     - ${item.status}: ${item._count.status}`);
    });

    // Test 5: Test upcoming reminders
    console.log("\n⏰ Testing Reminder Query:");
    const upcomingReminders = await prisma.reminder.findMany({
      where: {
        user_id: userWithData?.id,
        is_sent: false,
        reminder_date: {
          gte: new Date(),
        },
      },
      orderBy: { reminder_date: "asc" },
      take: 5,
    });
    console.log(`  ✅ Found ${upcomingReminders.length} upcoming reminders`);

    // Test 6: Test interview schedule
    console.log("\n🎯 Testing Interview Schedule Query:");
    const upcomingInterviews = await prisma.interview.findMany({
      where: {
        scheduled_at: {
          gte: new Date(),
        },
        status: "SCHEDULED",
      },
      include: {
        application: {
          select: { company: true, position: true },
        },
      },
      orderBy: { scheduled_at: "asc" },
      take: 5,
    });
    console.log(`  ✅ Found ${upcomingInterviews.length} upcoming interviews`);

    console.log("\n✅ All schema verification tests passed!");
    console.log("\n🎉 Database is ready for development!");
  } catch (error) {
    console.error("\n❌ Schema verification failed:", error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

verifySchema();
