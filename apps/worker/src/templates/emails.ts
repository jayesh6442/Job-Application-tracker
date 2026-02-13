export const emailTemplates = {
  interviewReminder: (data: {
    userName: string;
    company: string;
    position: string;
    interviewType: string;
    scheduledAt: Date;
    location?: string | null;
    interviewerName?: string | null;
  }) => {
    const formattedDate = new Date(data.scheduledAt).toLocaleDateString(
      "en-US",
      {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      },
    );

    return {
      subject: `Reminder: ${data.interviewType} Interview with ${data.company} Tomorrow`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Interview Reminder</h2>
          <p>Hi ${data.userName},</p>
          <p>This is a reminder that you have a <strong>${data.interviewType}</strong> interview scheduled for tomorrow:</p>
          
          <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p style="margin: 5px 0;"><strong>Company:</strong> ${data.company}</p>
            <p style="margin: 5px 0;"><strong>Position:</strong> ${data.position}</p>
            <p style="margin: 5px 0;"><strong>Type:</strong> ${data.interviewType}</p>
            <p style="margin: 5px 0;"><strong>Date & Time:</strong> ${formattedDate}</p>
            ${data.location ? `<p style="margin: 5px 0;"><strong>Location:</strong> ${data.location}</p>` : ""}
            ${data.interviewerName ? `<p style="margin: 5px 0;"><strong>Interviewer:</strong> ${data.interviewerName}</p>` : ""}
          </div>
          
          <p>Good luck with your interview!</p>
          <p>Best regards,<br>Job Tracker Team</p>
        </div>
      `,
    };
  },

  followUpReminder: (data: {
    userName: string;
    company: string;
    position: string;
    appliedDate: Date;
    daysSinceApplied: number;
  }) => {
    return {
      subject: `Follow-up Reminder: ${data.company}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Follow-up Reminder</h2>
          <p>Hi ${data.userName},</p>
          <p>It's been <strong>${data.daysSinceApplied} days</strong> since you applied to <strong>${data.company}</strong> for the <strong>${data.position}</strong> position.</p>
          
          <p>If you haven't heard back yet, now might be a good time to send a follow-up email to check on your application status.</p>
          
          <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p style="margin: 5px 0;"><strong>Company:</strong> ${data.company}</p>
            <p style="margin: 5px 0;"><strong>Position:</strong> ${data.position}</p>
            <p style="margin: 5px 0;"><strong>Applied:</strong> ${new Date(data.appliedDate).toLocaleDateString()}</p>
          </div>
          
          <p>Keep up the good work!</p>
          <p>Best regards,<br>Job Tracker Team</p>
        </div>
      `,
    };
  },

  customReminder: (data: {
    userName: string;
    message: string;
    company?: string;
    position?: string;
  }) => {
    return {
      subject: data.company
        ? `Reminder: ${data.company}`
        : "Job Tracker Reminder",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Reminder</h2>
          <p>Hi ${data.userName},</p>
          <p>${data.message}</p>
          
          ${
            data.company
              ? `
          <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p style="margin: 5px 0;"><strong>Company:</strong> ${data.company}</p>
            ${data.position ? `<p style="margin: 5px 0;"><strong>Position:</strong> ${data.position}</p>` : ""}
          </div>
          `
              : ""
          }
          
          <p>Best regards,<br>Job Tracker Team</p>
        </div>
      `,
    };
  },

  weeklyDigest: (data: {
    userName: string;
    weekStart: Date;
    totalApplications: number;
    newApplications: number;
    upcomingInterviews: number;
    pendingReminders: number;
    statusBreakdown: Record<string, number>;
  }) => {
    const weekRange = `${new Date(data.weekStart).toLocaleDateString()} - ${new Date().toLocaleDateString()}`;

    return {
      subject: `Weekly Digest: Your Job Search Progress`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Weekly Digest</h2>
          <p>Hi ${data.userName},</p>
          <p>Here's your job search summary for the week of <strong>${weekRange}</strong>:</p>
          
          <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin-top: 0;">This Week's Activity</h3>
            <p style="margin: 5px 0;">📄 <strong>${data.newApplications}</strong> new applications</p>
            <p style="margin: 5px 0;">🎯 <strong>${data.upcomingInterviews}</strong> upcoming interviews</p>
            <p style="margin: 5px 0;">⏰ <strong>${data.pendingReminders}</strong> pending reminders</p>
          </div>
          
          <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin-top: 0;">Application Status</h3>
            <p style="margin: 5px 0;"><strong>Total Applications:</strong> ${data.totalApplications}</p>
            ${Object.entries(data.statusBreakdown)
              .map(
                ([status, count]) =>
                  `<p style="margin: 5px 0;">• ${status}: ${count}</p>`,
              )
              .join("")}
          </div>
          
          <p>Keep pushing forward!</p>
          <p>Best regards,<br>Job Tracker Team</p>
        </div>
      `,
    };
  },
};
