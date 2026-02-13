import * as nodemailer from "nodemailer";

const SMTP_HOST = process.env.SMTP_HOST || "smtp.gmail.com";
const SMTP_PORT = parseInt(process.env.SMTP_PORT || "587");
const SMTP_USER = process.env.SMTP_USER || "";
const SMTP_PASS = process.env.SMTP_PASS || "";
const SMTP_FROM =
  process.env.SMTP_FROM || "Job Tracker <noreply@jobtracker.com>";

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

export interface EmailData {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export const emailService = {
  async sendEmail(data: EmailData): Promise<boolean> {
    try {
      // Skip sending in development if no SMTP configured
      if (
        process.env.NODE_ENV === "development" &&
        (!SMTP_USER || !SMTP_PASS)
      ) {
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
    } catch (error) {
      console.error("❌ Failed to send email:", error);
      return false;
    }
  },

  async verifyConnection(): Promise<boolean> {
    try {
      if (
        process.env.NODE_ENV === "development" &&
        (!SMTP_USER || !SMTP_PASS)
      ) {
        console.log("📧 [DEV MODE] Email service ready (SMTP not configured)");
        return true;
      }
      await transporter.verify();
      console.log("✅ SMTP connection verified");
      return true;
    } catch (error) {
      console.error("❌ SMTP connection failed:", error);
      return false;
    }
  },
};
