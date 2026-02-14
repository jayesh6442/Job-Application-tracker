"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const database_1 = require("@repo/database");
const email_js_1 = require("./services/email.js");
const emails_js_1 = require("./templates/emails.js");
const POLL_INTERVAL_MS = parseInt(process.env.POLL_INTERVAL_MS || "300000"); // 5 minutes default
async function processReminders() {
    console.log(`\n[${new Date().toISOString()}] 🔍 Checking for pending reminders...`);
    try {
        // Find all pending reminders that are due
        const reminders = await database_1.prisma.reminder.findMany({
            where: {
                is_sent: false,
                reminder_date: {
                    lte: new Date(),
                },
            },
            include: {
                user: true,
                application: {
                    include: {
                        interviews: {
                            where: {
                                scheduled_at: {
                                    gte: new Date(),
                                },
                            },
                            orderBy: {
                                scheduled_at: "asc",
                            },
                            take: 1,
                        },
                    },
                },
            },
            orderBy: {
                reminder_date: "asc",
            },
        });
        console.log(`   Found ${reminders.length} reminders to process`);
        for (const reminder of reminders) {
            try {
                let emailData;
                // Determine email type based on reminder context
                if (reminder.application &&
                    reminder.application.interviews.length > 0) {
                    // Interview reminder
                    const interview = reminder.application.interviews[0];
                    emailData = emails_js_1.emailTemplates.interviewReminder({
                        userName: reminder.user.name || "there",
                        company: reminder.application.company,
                        position: reminder.application.position,
                        interviewType: interview.type,
                        scheduledAt: interview.scheduled_at,
                        location: interview.location,
                        interviewerName: interview.interviewer_name,
                    });
                }
                else if (reminder.application) {
                    // Follow-up reminder
                    const daysSinceApplied = Math.floor((Date.now() -
                        new Date(reminder.application.applied_date).getTime()) /
                        (1000 * 60 * 60 * 24));
                    emailData = emails_js_1.emailTemplates.followUpReminder({
                        userName: reminder.user.name || "there",
                        company: reminder.application.company,
                        position: reminder.application.position,
                        appliedDate: reminder.application.applied_date,
                        daysSinceApplied,
                    });
                }
                else {
                    // Custom reminder
                    emailData = emails_js_1.emailTemplates.customReminder({
                        userName: reminder.user.name || "there",
                        message: reminder.message,
                    });
                }
                // Send email
                const sent = await email_js_1.emailService.sendEmail({
                    to: reminder.user.email,
                    subject: emailData.subject,
                    html: emailData.html,
                });
                if (sent) {
                    // Mark reminder as sent
                    await database_1.prisma.reminder.update({
                        where: { id: reminder.id },
                        data: {
                            is_sent: true,
                            sent_at: new Date(),
                        },
                    });
                    console.log(`   ✅ Sent reminder to ${reminder.user.email}`);
                }
                else {
                    console.log(`   ❌ Failed to send reminder to ${reminder.user.email}`);
                }
            }
            catch (error) {
                console.error(`   ❌ Error processing reminder ${reminder.id}:`, error);
            }
        }
        console.log(`[${new Date().toISOString()}] ✓ Done processing reminders`);
    }
    catch (error) {
        console.error("❌ Error fetching reminders:", error);
    }
}
async function startWorker() {
    console.log("🚀 Starting Reminder Worker...");
    console.log(`   Poll interval: ${POLL_INTERVAL_MS / 1000} seconds`);
    // Verify email connection
    await email_js_1.emailService.verifyConnection();
    // Run immediately on start
    await processReminders();
    // Set up polling
    setInterval(processReminders, POLL_INTERVAL_MS);
    console.log("✅ Worker is running. Press Ctrl+C to stop.");
}
// Handle graceful shutdown
process.on("SIGTERM", async () => {
    console.log("\n👋 Received SIGTERM, shutting down gracefully...");
    await database_1.prisma.$disconnect();
    process.exit(0);
});
process.on("SIGINT", async () => {
    console.log("\n👋 Received SIGINT, shutting down gracefully...");
    await database_1.prisma.$disconnect();
    process.exit(0);
});
// Start the worker
startWorker().catch((error) => {
    console.error("❌ Failed to start worker:", error);
    process.exit(1);
});
//# sourceMappingURL=index.js.map