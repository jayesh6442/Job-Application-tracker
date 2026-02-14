export declare const emailTemplates: {
    interviewReminder: (data: {
        userName: string;
        company: string;
        position: string;
        interviewType: string;
        scheduledAt: Date;
        location?: string | null;
        interviewerName?: string | null;
    }) => {
        subject: string;
        html: string;
    };
    followUpReminder: (data: {
        userName: string;
        company: string;
        position: string;
        appliedDate: Date;
        daysSinceApplied: number;
    }) => {
        subject: string;
        html: string;
    };
    customReminder: (data: {
        userName: string;
        message: string;
        company?: string;
        position?: string;
    }) => {
        subject: string;
        html: string;
    };
    weeklyDigest: (data: {
        userName: string;
        weekStart: Date;
        totalApplications: number;
        newApplications: number;
        upcomingInterviews: number;
        pendingReminders: number;
        statusBreakdown: Record<string, number>;
    }) => {
        subject: string;
        html: string;
    };
};
//# sourceMappingURL=emails.d.ts.map