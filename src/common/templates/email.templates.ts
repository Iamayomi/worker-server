export interface EmailTemplate {
  subject: string;
  html: string;
}

export interface TemplateData {
  [key: string]: string | number | boolean | undefined;
}

export const emailTemplates = {
  emailVerification: (data: TemplateData): EmailTemplate => ({
    subject: "Verify Your Email Address",
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,sans-serif;">
        <div style="max-width:600px;margin:0 auto;padding:40px 20px;">
          <div style="background-color:#ffffff;border-radius:8px;padding:40px;box-shadow:0 1px 3px rgba(0,0,0,0.1);">
            <h1 style="color:#18181b;font-size:24px;margin:0 0 24px;">Verify Your Email</h1>
            <p style="color:#71717a;font-size:16px;line-height:24px;margin:0 0 16px;">
              Hi ${data.name || "there"},
            </p>
            <p style="color:#71717a;font-size:16px;line-height:24px;margin:0 0 24px;">
              Use the code below to verify your email address. This code expires in 10 minutes.
            </p>
            <div style="background-color:#f4f4f5;border-radius:8px;padding:20px;text-align:center;margin:0 0 24px;">
              <span style="font-size:32px;font-weight:bold;color:#18181b;letter-spacing:8px;">${data.code}</span>
            </div>
            <p style="color:#a1a1aa;font-size:14px;line-height:20px;margin:0 0 8px;">
              If you didn't request this, you can safely ignore this email.
            </p>
          </div>
          <p style="color:#a1a1aa;font-size:12px;text-align:center;margin:24px 0 0;">
            © ${data.year || new Date().getFullYear()} ${data.appName || "Worker"}. All rights reserved.
          </p>
        </div>
      </body>
      </html>
    `,
  }),

  passwordReset: (data: TemplateData): EmailTemplate => ({
    subject: "Reset Your Password",
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,sans-serif;">
        <div style="max-width:600px;margin:0 auto;padding:40px 20px;">
          <div style="background-color:#ffffff;border-radius:8px;padding:40px;box-shadow:0 1px 3px rgba(0,0,0,0.1);">
            <h1 style="color:#18181b;font-size:24px;margin:0 0 24px;">Reset Your Password</h1>
            <p style="color:#71717a;font-size:16px;line-height:24px;margin:0 0 16px;">
              Hi ${data.name || "there"},
            </p>
            <p style="color:#71717a;font-size:16px;line-height:24px;margin:0 0 24px;">
              We received a request to reset your password. Use the code below to proceed.
            </p>
            <div style="background-color:#f4f4f5;border-radius:8px;padding:20px;text-align:center;margin:0 0 24px;">
              <span style="font-size:32px;font-weight:bold;color:#18181b;letter-spacing:8px;">${data.code}</span>
            </div>
            <p style="color:#71717a;font-size:16px;line-height:24px;margin:0 0 24px;">
              This code expires in 10 minutes. If you didn't request a password reset, you can safely ignore this email — your password will remain unchanged.
            </p>
          </div>
          <p style="color:#a1a1aa;font-size:12px;text-align:center;margin:24px 0 0;">
            © ${data.year || new Date().getFullYear()} ${data.appName || "Worker"}. All rights reserved.
          </p>
        </div>
      </body>
      </html>
    `,
  }),

  welcomeEmail: (data: TemplateData): EmailTemplate => ({
    subject: `Welcome to ${data.appName || "Worker"}!`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,sans-serif;">
        <div style="max-width:600px;margin:0 auto;padding:40px 20px;">
          <div style="background-color:#ffffff;border-radius:8px;padding:40px;box-shadow:0 1px 3px rgba(0,0,0,0.1);">
            <h1 style="color:#18181b;font-size:24px;margin:0 0 24px;">Welcome aboard!</h1>
            <p style="color:#71717a;font-size:16px;line-height:24px;margin:0 0 16px;">
              Hi ${data.name || "there"},
            </p>
            <p style="color:#71717a;font-size:16px;line-height:24px;margin:0 0 24px;">
              Your account has been created successfully. You're now part of the ${data.appName || "Worker"} community.
            </p>
            <p style="color:#71717a;font-size:16px;line-height:24px;margin:0 0 24px;">
              Start by completing your profile and exploring opportunities.
            </p>
          </div>
          <p style="color:#a1a1aa;font-size:12px;text-align:center;margin:24px 0 0;">
            © ${data.year || new Date().getFullYear()} ${data.appName || "Worker"}. All rights reserved.
          </p>
        </div>
      </body>
      </html>
    `,
  }),

  newDeviceLogin: (data: TemplateData): EmailTemplate => ({
    subject: "New Device Login Detected",
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,sans-serif;">
        <div style="max-width:600px;margin:0 auto;padding:40px 20px;">
          <div style="background-color:#ffffff;border-radius:8px;padding:40px;box-shadow:0 1px 3px rgba(0,0,0,0.1);">
            <h1 style="color:#18181b;font-size:24px;margin:0 0 24px;">New Device Login</h1>
            <p style="color:#71717a;font-size:16px;line-height:24px;margin:0 0 16px;">
              Hi ${data.name || "there"},
            </p>
            <p style="color:#71717a;font-size:16px;line-height:24px;margin:0 0 24px;">
              We noticed a login to your account from a new device.
            </p>
            <div style="background-color:#f4f4f5;border-radius:8px;padding:20px;margin:0 0 24px;">
              <p style="color:#18181b;font-size:14px;margin:0 0 8px;"><strong>Device:</strong> ${data.deviceInfo || "Unknown device"}</p>
              <p style="color:#18181b;font-size:14px;margin:0 0 8px;"><strong>Time:</strong> ${data.loginTime || "Just now"}</p>
              <p style="color:#18181b;font-size:14px;margin:0;"><strong>IP Address:</strong> ${data.ipAddress || "Unknown"}</p>
            </div>
            <p style="color:#71717a;font-size:16px;line-height:24px;margin:0 0 16px;">
              If this was you, no further action is needed. If you don't recognize this activity, please change your password immediately and contact support.
            </p>
          </div>
          <p style="color:#a1a1aa;font-size:12px;text-align:center;margin:24px 0 0;">
            © ${data.year || new Date().getFullYear()} ${data.appName || "Worker"}. All rights reserved.
          </p>
        </div>
      </body>
      </html>
    `,
  }),

  applicationConfirmation: (data: TemplateData): EmailTemplate => ({
    subject: "Application Submitted Successfully",
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,sans-serif;">
        <div style="max-width:600px;margin:0 auto;padding:40px 20px;">
          <div style="background-color:#ffffff;border-radius:8px;padding:40px;box-shadow:0 1px 3px rgba(0,0,0,0.1);">
            <h1 style="color:#18181b;font-size:24px;margin:0 0 24px;">Application Confirmed</h1>
            <p style="color:#71717a;font-size:16px;line-height:24px;margin:0 0 16px;">
              Hi ${data.name || "there"},
            </p>
            <p style="color:#71717a;font-size:16px;line-height:24px;margin:0 0 24px;">
              Your application for <strong>${data.jobTitle || "the position"}</strong> at <strong>${data.companyName || "the company"}</strong> has been submitted successfully.
            </p>
            <p style="color:#71717a;font-size:16px;line-height:24px;margin:0 0 24px;">
              You'll receive updates as your application progresses.
            </p>
          </div>
          <p style="color:#a1a1aa;font-size:12px;text-align:center;margin:24px 0 0;">
            © ${data.year || new Date().getFullYear()} ${data.appName || "Worker"}. All rights reserved.
          </p>
        </div>
      </body>
      </html>
    `,
  }),

  interviewInvitation: (data: TemplateData): EmailTemplate => ({
    subject: "Interview Invitation",
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,sans-serif;">
        <div style="max-width:600px;margin:0 auto;padding:40px 20px;">
          <div style="background-color:#ffffff;border-radius:8px;padding:40px;box-shadow:0 1px 3px rgba(0,0,0,0.1);">
            <h1 style="color:#18181b;font-size:24px;margin:0 0 24px;">You're Invited to Interview</h1>
            <p style="color:#71717a;font-size:16px;line-height:24px;margin:0 0 16px;">
              Hi ${data.name || "there"},
            </p>
            <p style="color:#71717a;font-size:16px;line-height:24px;margin:0 0 24px;">
              Great news! <strong>${data.companyName || "The company"}</strong> has invited you for an interview for <strong>${data.jobTitle || "the position"}</strong>.
            </p>
            <div style="background-color:#f4f4f5;border-radius:8px;padding:20px;margin:0 0 24px;">
              <p style="color:#18181b;font-size:14px;margin:0 0 8px;"><strong>Date:</strong> ${data.date || "TBD"}</p>
              <p style="color:#18181b;font-size:14px;margin:0 0 8px;"><strong>Time:</strong> ${data.time || "TBD"}</p>
              <p style="color:#18181b;font-size:14px;margin:0;"><strong>Type:</strong> ${data.interviewType || "Online"}</p>
            </div>
            <p style="color:#71717a;font-size:16px;line-height:24px;margin:0;">
              Please confirm your availability.
            </p>
          </div>
          <p style="color:#a1a1aa;font-size:12px;text-align:center;margin:24px 0 0;">
            © ${data.year || new Date().getFullYear()} ${data.appName || "Worker"}. All rights reserved.
          </p>
        </div>
      </body>
      </html>
    `,
  }),

  offerLetter: (data: TemplateData): EmailTemplate => ({
    subject: "Job Offer - Congratulations!",
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,sans-serif;">
        <div style="max-width:600px;margin:0 auto;padding:40px 20px;">
          <div style="background-color:#ffffff;border-radius:8px;padding:40px;box-shadow:0 1px 3px rgba(0,0,0,0.1);">
            <h1 style="color:#18181b;font-size:24px;margin:0 0 24px;">Congratulations! 🎉</h1>
            <p style="color:#71717a;font-size:16px;line-height:24px;margin:0 0 16px;">
              Hi ${data.name || "there"},
            </p>
            <p style="color:#71717a;font-size:16px;line-height:24px;margin:0 0 24px;">
              We're thrilled to offer you the position of <strong>${data.jobTitle || "the role"}</strong> at <strong>${data.companyName || "the company"}</strong>.
            </p>
            <p style="color:#71717a;font-size:16px;line-height:24px;margin:0 0 24px;">
              Please review the offer details and let us know your decision.
            </p>
          </div>
          <p style="color:#a1a1aa;font-size:12px;text-align:center;margin:24px 0 0;">
            © ${data.year || new Date().getFullYear()} ${data.appName || "Worker"}. All rights reserved.
          </p>
        </div>
      </body>
      </html>
    `,
  }),

  rejectionEmail: (data: TemplateData): EmailTemplate => ({
    subject: "Application Update",
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,sans-serif;">
        <div style="max-width:600px;margin:0 auto;padding:40px 20px;">
          <div style="background-color:#ffffff;border-radius:8px;padding:40px;box-shadow:0 1px 3px rgba(0,0,0,0.1);">
            <h1 style="color:#18181b;font-size:24px;margin:0 0 24px;">Application Update</h1>
            <p style="color:#71717a;font-size:16px;line-height:24px;margin:0 0 16px;">
              Hi ${data.name || "there"},
            </p>
            <p style="color:#71717a;font-size:16px;line-height:24px;margin:0 0 24px;">
              Thank you for your interest in <strong>${data.jobTitle || "the position"}</strong> at <strong>${data.companyName || "the company"}</strong>.
            </p>
            <p style="color:#71717a;font-size:16px;line-height:24px;margin:0 0 24px;">
              After careful consideration, we've decided to move forward with other candidates. We encourage you to apply for future positions that match your skills.
            </p>
            <p style="color:#71717a;font-size:16px;line-height:24px;margin:0;">
              We wish you the best in your job search.
            </p>
          </div>
          <p style="color:#a1a1aa;font-size:12px;text-align:center;margin:24px 0 0;">
            © ${data.year || new Date().getFullYear()} ${data.appName || "Worker"}. All rights reserved.
          </p>
        </div>
      </body>
      </html>
    `,
  }),
};
