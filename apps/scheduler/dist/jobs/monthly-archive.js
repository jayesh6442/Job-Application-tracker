"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.archiveOldApplications = archiveOldApplications;
const database_1 = require("@repo/database");
async function archiveOldApplications() {
    console.log(`\n[${new Date().toISOString()}] 📦 Running monthly archive job...`);
    try {
        // Find applications older than 1 year with terminal status
        const oneYearAgo = new Date();
        oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
        const oldApplications = await database_1.prisma.application.findMany({
            where: {
                updated_at: {
                    lt: oneYearAgo,
                },
                status: {
                    in: ["REJECTED", "WITHDRAWN", "ACCEPTED"],
                },
            },
            select: {
                id: true,
                company: true,
                position: true,
                status: true,
                updated_at: true,
            },
        });
        console.log(`   Found ${oldApplications.length} old applications to archive`);
        if (oldApplications.length === 0) {
            console.log("   ℹ️ No applications to archive this month");
            return;
        }
        // Log what would be archived (in a real app, you might move these to an archive table)
        console.log("   Applications that would be archived:");
        for (const app of oldApplications.slice(0, 10)) {
            // Show first 10
            const daysOld = Math.floor((Date.now() - new Date(app.updated_at).getTime()) /
                (1000 * 60 * 60 * 24));
            console.log(`     - ${app.company} (${app.status}) - ${daysOld} days old`);
        }
        if (oldApplications.length > 10) {
            console.log(`     ... and ${oldApplications.length - 10} more`);
        }
        // Note: In a real implementation, you might:
        // 1. Move applications to an archive table
        // 2. Compress/optimize storage
        // 3. Generate archive reports
        // For now, we just log and could optionally soft-delete
        console.log(`   ✓ Monthly archive job complete: ${oldApplications.length} applications identified for archiving`);
        // Return the count for reporting
        return {
            archived: oldApplications.length,
            applications: oldApplications,
        };
    }
    catch (error) {
        console.error("❌ Error in monthly archive job:", error);
        throw error;
    }
}
//# sourceMappingURL=monthly-archive.js.map