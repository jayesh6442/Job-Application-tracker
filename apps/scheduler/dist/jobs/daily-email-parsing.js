"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.processPendingEmails = processPendingEmails;
const database_1 = require("@repo/database");
async function processPendingEmails() {
    console.log(`\n[${new Date().toISOString()}] 📧 Running daily email parsing check...`);
    try {
        // Find all pending or manual review parsed emails
        const pendingEmails = await database_1.prisma.parsedEmail.findMany({
            where: {
                parsing_status: {
                    in: ["PENDING", "MANUAL_REVIEW"],
                },
                created_at: {
                    // Only process emails from last 7 days
                    gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
                },
            },
            include: {
                emailAccount: {
                    include: {
                        user: true,
                    },
                },
            },
        });
        console.log(`   Found ${pendingEmails.length} pending emails to process`);
        let processedCount = 0;
        let autoCreatedCount = 0;
        let failedCount = 0;
        for (const email of pendingEmails) {
            try {
                const parsedData = email.parsed_data;
                if (!parsedData) {
                    console.log(`   ⚠️ Email ${email.id} has no parsed data, skipping`);
                    continue;
                }
                // Check if we can auto-create application (high confidence)
                if (email.parsing_status === "PENDING" &&
                    parsedData.confidence >= 80 &&
                    parsedData.company &&
                    parsedData.position) {
                    // Create application
                    const application = await database_1.prisma.$transaction(async (tx) => {
                        const app = await tx.application.create({
                            data: {
                                user_id: email.emailAccount.user_id,
                                company: parsedData.company,
                                position: parsedData.position,
                                location: parsedData.location || null,
                                status: parsedData.status || "APPLIED",
                                applied_date: new Date(),
                                notes: `Auto-created from email (confidence: ${parsedData.confidence}%)`,
                            },
                        });
                        await tx.parsedEmail.update({
                            where: { id: email.id },
                            data: {
                                application_id: app.id,
                                parsing_status: "SUCCESS",
                                parsed_at: new Date(),
                            },
                        });
                        await tx.activityLog.create({
                            data: {
                                application_id: app.id,
                                activity_type: database_1.ActivityType.EMAIL_PARSED,
                                description: `Application auto-created from email: ${parsedData.company} - ${parsedData.position}`,
                            },
                        });
                        return app;
                    });
                    autoCreatedCount++;
                    console.log(`   ✅ Auto-created application for ${parsedData.company}`);
                }
                else if (email.parsing_status === "PENDING" &&
                    parsedData.confidence < 50) {
                    // Mark as failed if too low confidence
                    await database_1.prisma.parsedEmail.update({
                        where: { id: email.id },
                        data: {
                            parsing_status: "FAILED",
                            parsing_error: "Low confidence after reprocessing",
                        },
                    });
                    console.log(`   ⚠️ Marked email ${email.id} as FAILED (low confidence)`);
                }
                else {
                    console.log(`   ℹ️ Email ${email.id} kept in status: ${email.parsing_status}`);
                }
                processedCount++;
            }
            catch (error) {
                failedCount++;
                console.error(`   ❌ Error processing email ${email.id}:`, error);
            }
        }
        console.log(`   ✓ Daily email parsing complete: ${processedCount} processed, ${autoCreatedCount} auto-created, ${failedCount} failed`);
    }
    catch (error) {
        console.error("❌ Error in daily email parsing:", error);
    }
}
//# sourceMappingURL=daily-email-parsing.js.map