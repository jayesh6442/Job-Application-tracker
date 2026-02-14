export interface EmailData {
    to: string;
    subject: string;
    html: string;
    text?: string;
}
export declare const emailService: {
    sendEmail(data: EmailData): Promise<boolean>;
    verifyConnection(): Promise<boolean>;
};
//# sourceMappingURL=email.d.ts.map