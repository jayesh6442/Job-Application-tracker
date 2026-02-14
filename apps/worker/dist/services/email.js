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
exports.emailService = void 0;
const nodemailer = __importStar(require("nodemailer"));
const SMTP_HOST = process.env.SMTP_HOST || "smtp.gmail.com";
const SMTP_PORT = parseInt(process.env.SMTP_PORT || "587");
const SMTP_USER = process.env.SMTP_USER || "";
const SMTP_PASS = process.env.SMTP_PASS || "";
const SMTP_FROM = process.env.SMTP_FROM || "Job Tracker <noreply@jobtracker.com>";
// Create transporter
const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: SMTP_PORT === 465,
    auth: {
        user: SMTP_USER,
        pass: SMTP_PASS,
    },
});
exports.emailService = {
    async sendEmail(data) {
        try {
            // Skip sending in development if no SMTP configured
            if (process.env.NODE_ENV === "development" &&
                (!SMTP_USER || !SMTP_PASS)) {
                console.log("📧 [DEV MODE] Email would be sent:");
                console.log("   To:", data.to);
                console.log("   Subject:", data.subject);
                console.log("   HTML:", data.html.substring(0, 200) + "...");
                return true;
            }
            await transporter.sendMail({
                from: SMTP_FROM,
                to: data.to,
                subject: data.subject,
                html: data.html,
                text: data.text || data.html.replace(/<[^>]*>/g, ""),
            });
            console.log(`✅ Email sent to ${data.to}`);
            return true;
        }
        catch (error) {
            console.error("❌ Failed to send email:", error);
            return false;
        }
    },
    async verifyConnection() {
        try {
            if (process.env.NODE_ENV === "development" &&
                (!SMTP_USER || !SMTP_PASS)) {
                console.log("📧 [DEV MODE] Email service ready (SMTP not configured)");
                return true;
            }
            await transporter.verify();
            console.log("✅ SMTP connection verified");
            return true;
        }
        catch (error) {
            console.error("❌ SMTP connection failed:", error);
            return false;
        }
    },
};
//# sourceMappingURL=email.js.map