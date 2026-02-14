"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.checkAndSendReminders = checkAndSendReminders;
const database_1 = require("@repo/database");
const nodemailer = __importStar(require("nodemailer"));
const SMTP_HOST = process.env.SMTP_HOST || "smtp.gmail.com";
const SMTP_PORT = parseInt(process.env.SMTP_PORT || "587");
const SMTP_USER = process.env.SMTP_USER || "";
const SMTP_PASS = process.env.SMTP_PASS || "";
const SMTP_FROM = process.env.SMTP_FROM || "Job Tracker <noreply@jobtracker.com>";
const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: SMTP_PORT === 465,
    auth: {
        user: SMTP_USER,
        pass: SMTP_PASS,
    },
});
async function checkAndSendReminders() {
    console.log(`\n[${new Date().toISOString()}] 📅 Running daily reminder check...`);
    try {
        // Find all pending reminders that are due today or overdue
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
        });
        console.log(`   Found ${reminders.length} reminders to process`);
        let sentCount = 0;
        let failedCount = 0;
        for (const reminder of reminders) {
            try {
                // Build email content based on reminder type
                let subject = "Job Tracker Reminder";
                let html = "";
                if (reminder.application) {
                    const app = reminder.application;
                    if (app.interviews.length > 0) {
                        // Interview reminder
                        const interview = app.interviews[0];
                        const interviewDate = new Date(interview.scheduled_at).toLocaleDateString("en-US", {
                            weekday: "long",
                            month: "long",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                        });
                        subject = `Reminder: ${interview.type} Interview with ${app.company} Tomorrow`;
                        html = `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2 style="color: #333;">Interview Reminder</h2>
                <p>Hi ${reminder.user.name || "there"},</p>
                <p>You have a <strong>${interview.type}</strong> interview scheduled:</p>
                <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
                  <p><strong>Company:</strong> ${app.company}</p>
                  <p><strong>Position:</strong> ${app.position}</p>
                  <p><strong>Date & Time:</strong> ${interviewDate}</p>
                  ${interview.location ? `<p><strong>Location:</strong> ${interview.location}</p>` : ""}
                  ${interview.interviewer_name ? `<p><strong>Interviewer:</strong> ${interview.interviewer_name}</p>` : ""}
                </div>
                <p>${reminder.message}</p>
                <p>Good luck!</p>
              </div>
            `;
                    }
                    else {
                        // Follow-up reminder
                        const daysSinceApplied = Math.floor((Date.now() - new Date(app.applied_date).getTime()) /
                            (1000 * 60 * 60 * 24));
                        subject = `Follow-up Reminder: ${app.company}`;
                        html = `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2 style="color: #333;">Follow-up Reminder</h2>
                <p>Hi ${reminder.user.name || "there"},</p>
                <p>It's been <strong>${daysSinceApplied} days</strong> since you applied to <strong>${app.company}</strong>.</p>
                <p>${reminder.message}</p>
                <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
                  <p><strong>Company:</strong> ${app.company}</p>
                  <p><strong>Position:</strong> ${app.position}</p>
                </div>
              </div>
            `;
                    }
                }
                else {
                    // Custom reminder
                    html = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #333;">Reminder</h2>
              <p>Hi ${reminder.user.name || "there"},</p>
              <p>${reminder.message}</p>
            </div>
          `;
                }
                // Send email (or log in dev mode)
                if (process.env.NODE_ENV === "development" &&
                    (!SMTP_USER || !SMTP_PASS)) {
                    console.log(`   📧 [DEV] Would send to ${reminder.user.email}: ${subject}`);
                }
                else {
                    await transporter.sendMail({
                        from: SMTP_FROM,
                        to: reminder.user.email,
                        subject,
                        html,
                    });
                }
                // Mark as sent
                await database_1.prisma.reminder.update({
                    where: { id: reminder.id },
                    data: {
                        is_sent: true,
                        sent_at: new Date(),
                    },
                });
                sentCount++;
                console.log(`   ✅ Sent reminder to ${reminder.user.email}`);
            }
            catch (error) {
                failedCount++;
                console.error(`   ❌ Failed to send reminder ${reminder.id}:`, error);
            }
        }
        console.log(`   ✓ Daily reminder check complete: ${sentCount} sent, ${failedCount} failed`);
    }
    catch (error) {
        console.error("❌ Error in daily reminder check:", error);
    }
}
//# sourceMappingURL=daily-reminders.js.map