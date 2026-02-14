"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const node_cron_1 = __importDefault(require("node-cron"));
const daily_reminders_js_1 = require("./jobs/daily-reminders.js");
const daily_email_parsing_js_1 = require("./jobs/daily-email-parsing.js");
const weekly_digest_js_1 = require("./jobs/weekly-digest.js");
const monthly_archive_js_1 = require("./jobs/monthly-archive.js");
const normalizeCron = (value, fallback) => (value || fallback).trim().replace(/^["']|["']$/g, "");
// Cron schedules (can be overridden by env vars)
const DAILY_SCHEDULE = normalizeCron(process.env.DAILY_JOB_SCHEDULE, "0 9 * * *"); // 9:00 AM daily
const WEEKLY_SCHEDULE = normalizeCron(process.env.WEEKLY_JOB_SCHEDULE, "0 9 * * 1"); // 9:00 AM Monday
const MONTHLY_SCHEDULE = normalizeCron(process.env.MONTHLY_JOB_SCHEDULE, "0 9 1 * *"); // 9:00 AM 1st of month
console.log("🚀 Starting Scheduler Service...");
console.log("");
console.log("📅 Job Schedules:");
console.log(`   Daily reminders: ${DAILY_SCHEDULE}`);
console.log(`   Weekly digest: ${WEEKLY_SCHEDULE}`);
console.log(`   Monthly archive: ${MONTHLY_SCHEDULE}`);
console.log("");
// Daily job - Reminders and email parsing
const dailyJob = node_cron_1.default.schedule(DAILY_SCHEDULE, async () => {
    console.log("\n" + "=".repeat(60));
    console.log("🔔 RUNNING DAILY JOBS");
    console.log("=".repeat(60));
    await (0, daily_reminders_js_1.checkAndSendReminders)();
    await (0, daily_email_parsing_js_1.processPendingEmails)();
    console.log("=".repeat(60));
    console.log("✅ DAILY JOBS COMPLETE");
    console.log("=".repeat(60) + "\n");
}, {
    scheduled: true,
    timezone: "UTC",
});
// Weekly job - Digest emails
const weeklyJob = node_cron_1.default.schedule(WEEKLY_SCHEDULE, async () => {
    console.log("\n" + "=".repeat(60));
    console.log("📊 RUNNING WEEKLY JOB");
    console.log("=".repeat(60));
    await (0, weekly_digest_js_1.sendWeeklyDigest)();
    console.log("=".repeat(60));
    console.log("✅ WEEKLY JOB COMPLETE");
    console.log("=".repeat(60) + "\n");
}, {
    scheduled: true,
    timezone: "UTC",
});
// Monthly job - Archive old applications
const monthlyJob = node_cron_1.default.schedule(MONTHLY_SCHEDULE, async () => {
    console.log("\n" + "=".repeat(60));
    console.log("📦 RUNNING MONTHLY JOB");
    console.log("=".repeat(60));
    await (0, monthly_archive_js_1.archiveOldApplications)();
    console.log("=".repeat(60));
    console.log("✅ MONTHLY JOB COMPLETE");
    console.log("=".repeat(60) + "\n");
}, {
    scheduled: true,
    timezone: "UTC",
});
console.log("✅ All scheduled jobs registered");
console.log("📝 Scheduler is running. Press Ctrl+C to stop.");
console.log("");
// Run daily jobs immediately on startup (for testing)
if (process.env.RUN_ON_START === "true") {
    console.log("🧪 RUN_ON_START is true, running jobs immediately...\n");
    (0, daily_reminders_js_1.checkAndSendReminders)();
    (0, daily_email_parsing_js_1.processPendingEmails)();
}
// Handle graceful shutdown
process.on("SIGTERM", () => {
    console.log("\n👋 Received SIGTERM, stopping scheduler...");
    dailyJob.stop();
    weeklyJob.stop();
    monthlyJob.stop();
    console.log("✅ Scheduler stopped");
    process.exit(0);
});
process.on("SIGINT", () => {
    console.log("\n👋 Received SIGINT, stopping scheduler...");
    dailyJob.stop();
    weeklyJob.stop();
    monthlyJob.stop();
    console.log("✅ Scheduler stopped");
    process.exit(0);
});
//# sourceMappingURL=index.js.map