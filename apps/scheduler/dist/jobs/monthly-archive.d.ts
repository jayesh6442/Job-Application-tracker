export declare function archiveOldApplications(): Promise<{
    archived: number;
    applications: {
        id: string;
        updated_at: Date;
        company: string;
        position: string;
        status: import("@repo/database").$Enums.ApplicationStatus;
    }[];
} | undefined>;
//# sourceMappingURL=monthly-archive.d.ts.map