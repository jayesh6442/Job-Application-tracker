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
exports.sendWeeklyDigest = sendWeeklyDigest;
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
async function sendWeeklyDigest() {
    console.log(`\n[${new Date().toISOString()}] 📊 Running weekly digest job...`);
    try {
        // Get all active users with applications
        const users = await database_1.prisma.user.findMany({
            where: {
                applications: {
                    some: {}, // At least one application
                },
            },
        });
        console.log(`   Found ${users.length} users to send digest to`);
        let sentCount = 0;
        let failedCount = 0;
        for (const user of users) {
            try {
                // Calculate date range (last 7 days)
                const weekStart = new Date();
                weekStart.setDate(weekStart.getDate() - 7);
                // Get statistics
                const totalApplications = await database_1.prisma.application.count({
                    where: { user_id: user.id },
                });
                const newApplications = await database_1.prisma.application.count({
                    where: {
                        user_id: user.id,
                        created_at: {
                            gte: weekStart,
                        },
                    },
                });
                const upcomingInterviews = await database_1.prisma.interview.count({
                    where: {
                        application: { user_id: user.id },
                        scheduled_at: {
                            gte: new Date(),
                            lte: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
                        },
                        status: "SCHEDULED",
                    },
                });
                const pendingReminders = await database_1.prisma.reminder.count({
                    where: {
                        user_id: user.id,
                        is_sent: false,
                        reminder_date: {
                            gte: new Date(),
                        },
                    },
                });
                // Get status breakdown
                const statusCounts = await database_1.prisma.application.groupBy({
                    by: ["status"],
                    where: { user_id: user.id },
                    _count: { status: true },
                });
                const statusBreakdown = statusCounts.reduce((acc, item) => {
                    acc[item.status] = item._count.status;
                    return acc;
                }, {});
                // Build email
                const weekRange = `${weekStart.toLocaleDateString()} - ${new Date().toLocaleDateString()}`;
                const html = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #333;">Weekly Digest</h2>
            <p>Hi ${user.name || "there"},</p>
            <p>Here's your job search summary for the week of <strong>${weekRange}</strong>:</p>
            
            <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h3 style="margin-top: 0;">This Week's Activity</h3>
              <p>📄 <strong>${newApplications}</strong> new applications</p>
              <p>🎯 <strong>${upcomingInterviews}</strong> upcoming interviews</p>
              <p>⏰ <strong>${pendingReminders}</strong> pending reminders</p>
            </div>
            
            <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h3 style="margin-top: 0;">Application Status</h3>
              <p><strong>Total Applications:</strong> ${totalApplications}</p>
              ${Object.entries(statusBreakdown)
                    .map(([status, count]) => `<p>• ${status}: ${count}</p>`)
                    .join("")}
            </div>
            
            <p>Keep pushing forward!</p>
            <p>Best regards,<br>Job Tracker Team</p>
          </div>
        `;
                // Send email (or log in dev mode)
                if (process.env.NODE_ENV === "development" &&
                    (!SMTP_USER || !SMTP_PASS)) {
                    console.log(`   📧 [DEV] Would send weekly digest to ${user.email}`);
                }
                else {
                    await transporter.sendMail({
                        from: SMTP_FROM,
                        to: user.email,
                        subject: "Weekly Digest: Your Job Search Progress",
                        html,
                    });
                }
                sentCount++;
                console.log(`   ✅ Sent weekly digest to ${user.email}`);
            }
            catch (error) {
                failedCount++;
                console.error(`   ❌ Failed to send digest to ${user.email}:`, error);
            }
        }
        console.log(`   ✓ Weekly digest complete: ${sentCount} sent, ${failedCount} failed`);
    }
    catch (error) {
        console.error("❌ Error in weekly digest job:", error);
    }
}
//# sourceMappingURL=weekly-digest.js.map