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
      <body style="margin:0;padding:0;background-color:#f5f5f5;font-family:Arial,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;">
        <div style="max-width:600px;margin:0 auto;padding:40px 20px;">
          <div style="background-color:#ffffff;border:1px solid #e4e4e7;border-radius:16px;padding:40px;box-shadow:0 8px 30px rgba(10,10,10,0.06);">
            <div style="margin:0 0 32px;color:#0a0a0a;font-size:17px;font-weight:800;letter-spacing:-0.6px;">WOKKA <span style="color:#a1a1aa;font-weight:400;">/ WORK, CONNECTED</span></div>
            <h1 style="color:#0a0a0a;font-size:24px;margin:0 0 24px;">Verify Your Email</h1>
            <p style="color:#52525b;font-size:16px;line-height:24px;margin:0 0 16px;">
              Hi ${data.name || "there"},
            </p>
            <p style="color:#52525b;font-size:16px;line-height:24px;margin:0 0 24px;">
              Use the code below to verify your email address. This code expires in 10 minutes.
            </p>
            <div style="background-color:#f5f5f5;border:1px solid #e4e4e7;border-radius:12px;padding:24px;text-align:center;margin:0 0 24px;">
              <span style="font-size:32px;font-weight:bold;color:#0a0a0a;letter-spacing:8px;">${data.code}</span>
            </div>
            <p style="color:#71717a;font-size:14px;line-height:20px;margin:0 0 8px;">
              If you didn't request this, you can safely ignore this email.
            </p>
          </div>
          <p style="color:#71717a;font-size:12px;text-align:center;margin:24px 0 0;">
            © ${data.year || new Date().getFullYear()} ${data.appName || "Wokka"}. All rights reserved.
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
      <body style="margin:0;padding:0;background-color:#f5f5f5;font-family:Arial,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;">
        <div style="max-width:600px;margin:0 auto;padding:40px 20px;">
          <div style="background-color:#ffffff;border:1px solid #e4e4e7;border-radius:16px;padding:40px;box-shadow:0 8px 30px rgba(10,10,10,0.06);">
            <div style="margin:0 0 32px;color:#0a0a0a;font-size:17px;font-weight:800;letter-spacing:-0.6px;">WOKKA <span style="color:#a1a1aa;font-weight:400;">/ WORK, CONNECTED</span></div>
            <h1 style="color:#0a0a0a;font-size:24px;margin:0 0 24px;">Reset Your Password</h1>
            <p style="color:#52525b;font-size:16px;line-height:24px;margin:0 0 16px;">
              Hi ${data.name || "there"},
            </p>
            <p style="color:#52525b;font-size:16px;line-height:24px;margin:0 0 24px;">
              We received a request to reset your password. Use the code below to proceed.
            </p>
            <div style="background-color:#f5f5f5;border:1px solid #e4e4e7;border-radius:12px;padding:24px;text-align:center;margin:0 0 24px;">
              <span style="font-size:32px;font-weight:bold;color:#0a0a0a;letter-spacing:8px;">${data.code}</span>
            </div>
            <p style="color:#52525b;font-size:16px;line-height:24px;margin:0 0 24px;">
              This code expires in 10 minutes. If you didn't request a password reset, you can safely ignore this email — your password will remain unchanged.
            </p>
          </div>
          <p style="color:#71717a;font-size:12px;text-align:center;margin:24px 0 0;">
            © ${data.year || new Date().getFullYear()} ${data.appName || "Wokka"}. All rights reserved.
          </p>
        </div>
      </body>
      </html>
    `,
  }),

  welcomeEmail: (data: TemplateData): EmailTemplate => ({
    subject: `Welcome to ${data.appName || "Wokka"}!`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin:0;padding:0;background-color:#f5f5f5;font-family:Arial,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;">
        <div style="max-width:600px;margin:0 auto;padding:40px 20px;">
          <div style="background-color:#ffffff;border:1px solid #e4e4e7;border-radius:16px;padding:40px;box-shadow:0 8px 30px rgba(10,10,10,0.06);">
            <div style="margin:0 0 32px;color:#0a0a0a;font-size:17px;font-weight:800;letter-spacing:-0.6px;">WOKKA <span style="color:#a1a1aa;font-weight:400;">/ WORK, CONNECTED</span></div>
            <h1 style="color:#0a0a0a;font-size:24px;margin:0 0 24px;">Welcome aboard!</h1>
            <p style="color:#52525b;font-size:16px;line-height:24px;margin:0 0 16px;">
              Hi ${data.name || "there"},
            </p>
            <p style="color:#52525b;font-size:16px;line-height:24px;margin:0 0 24px;">
              Your account has been created successfully. You're now part of the ${data.appName || "Wokka"} community.
            </p>
            <p style="color:#52525b;font-size:16px;line-height:24px;margin:0 0 24px;">
              Start by completing your profile and exploring opportunities.
            </p>
          </div>
          <p style="color:#71717a;font-size:12px;text-align:center;margin:24px 0 0;">
            © ${data.year || new Date().getFullYear()} ${data.appName || "Wokka"}. All rights reserved.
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
      <body style="margin:0;padding:0;background-color:#f5f5f5;font-family:Arial,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;">
        <div style="max-width:600px;margin:0 auto;padding:40px 20px;">
          <div style="background-color:#ffffff;border:1px solid #e4e4e7;border-radius:16px;padding:40px;box-shadow:0 8px 30px rgba(10,10,10,0.06);">
            <div style="margin:0 0 32px;color:#0a0a0a;font-size:17px;font-weight:800;letter-spacing:-0.6px;">WOKKA <span style="color:#a1a1aa;font-weight:400;">/ WORK, CONNECTED</span></div>
            <h1 style="color:#0a0a0a;font-size:24px;margin:0 0 24px;">New Device Login</h1>
            <p style="color:#52525b;font-size:16px;line-height:24px;margin:0 0 16px;">
              Hi ${data.name || "there"},
            </p>
            <p style="color:#52525b;font-size:16px;line-height:24px;margin:0 0 24px;">
              We noticed a login to your account from a new device.
            </p>
            <div style="background-color:#fafafa;border:1px solid #e4e4e7;border-radius:12px;padding:20px;margin:0 0 24px;">
              <p style="color:#0a0a0a;font-size:14px;margin:0 0 8px;"><strong>Device:</strong> ${data.deviceInfo || "Unknown device"}</p>
              <p style="color:#0a0a0a;font-size:14px;margin:0 0 8px;"><strong>Time:</strong> ${data.loginTime || "Just now"}</p>
              <p style="color:#0a0a0a;font-size:14px;margin:0;"><strong>IP Address:</strong> ${data.ipAddress || "Unknown"}</p>
            </div>
            <p style="color:#52525b;font-size:16px;line-height:24px;margin:0 0 16px;">
              If this was you, no further action is needed. If you don't recognize this activity, please change your password immediately and contact support.
            </p>
          </div>
          <p style="color:#71717a;font-size:12px;text-align:center;margin:24px 0 0;">
            © ${data.year || new Date().getFullYear()} ${data.appName || "Wokka"}. All rights reserved.
          </p>
        </div>
      </body>
      </html>
    `,
  }),

  weeklyAnalyticsSummary: (data: TemplateData): EmailTemplate => ({
    subject: "Your Weekly Analytics Summary",
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin:0;padding:0;background-color:#f5f5f5;font-family:Arial,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;">
        <div style="max-width:600px;margin:0 auto;padding:40px 20px;">
          <div style="background-color:#ffffff;border:1px solid #e4e4e7;border-radius:16px;padding:40px;box-shadow:0 8px 30px rgba(10,10,10,0.06);">
            <div style="margin:0 0 32px;color:#0a0a0a;font-size:17px;font-weight:800;letter-spacing:-0.6px;">WOKKA <span style="color:#a1a1aa;font-weight:400;">/ WORK, CONNECTED</span></div>
            <h1 style="color:#0a0a0a;font-size:24px;margin:0 0 24px;">Your Weekly Analytics</h1>
            <p style="color:#52525b;font-size:16px;line-height:24px;margin:0 0 24px;">
              Hi ${data.name || "there"}, here's how you performed on ${data.appName || "Wokka"} this week.
            </p>
            <div style="background-color:#fafafa;border:1px solid #e4e4e7;border-radius:12px;padding:20px;margin:0 0 24px;">
              <p style="color:#0a0a0a;font-size:16px;margin:0 0 8px;"><strong>${data.metric1Label || "Metric"}:</strong> ${data.metric1Value ?? "—"}</p>
              <p style="color:#0a0a0a;font-size:16px;margin:0 0 8px;"><strong>${data.metric2Label || "Metric"}:</strong> ${data.metric2Value ?? "—"}</p>
              <p style="color:#0a0a0a;font-size:16px;margin:0 0 8px;"><strong>${data.metric3Label || "Metric"}:</strong> ${data.metric3Value ?? "—"}</p>
              <p style="color:#0a0a0a;font-size:16px;margin:0;"><strong>${data.metric4Label || "Metric"}:</strong> ${data.metric4Value ?? "—"}</p>
            </div>
            <p style="color:#52525b;font-size:14px;line-height:20px;margin:0 0 8px;">
              ${data.insight || "Check your dashboard for a full breakdown."}
            </p>
            <p style="color:#71717a;font-size:14px;line-height:20px;margin:0 0 8px;">
              You can opt out of these emails anytime in your analytics preferences.
            </p>
          </div>
          <p style="color:#71717a;font-size:12px;text-align:center;margin:24px 0 0;">
            © ${data.year || new Date().getFullYear()} ${data.appName || "Wokka"}. All rights reserved.
          </p>
        </div>
      </body>
      </html>
    `,
  }),

  "job-alert-blast": (data: TemplateData): EmailTemplate => ({
    subject: `New Job Opportunity: ${data.jobTitle || "A new role"} at ${data.companyName || "a company"}`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin:0;padding:0;background-color:#f5f5f5;font-family:Arial,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;">
        <div style="max-width:600px;margin:0 auto;padding:40px 20px;">
          <div style="background-color:#ffffff;border:1px solid #e4e4e7;border-radius:16px;padding:40px;box-shadow:0 8px 30px rgba(10,10,10,0.06);">
            <div style="margin:0 0 32px;color:#0a0a0a;font-size:17px;font-weight:800;letter-spacing:-0.6px;">WOKKA <span style="color:#a1a1aa;font-weight:400;">/ WORK, CONNECTED</span></div>
            <h1 style="color:#0a0a0a;font-size:24px;margin:0 0 24px;">${data.jobTitle || "A new job"} at ${data.companyName || "a company"}</h1>
            <p style="color:#52525b;font-size:16px;line-height:24px;margin:0 0 16px;">
              Hi ${data.name || "there"},
            </p>
            <p style="color:#52525b;font-size:16px;line-height:24px;margin:0 0 16px;">
              A new job matched your profile. Here are the details:
            </p>
            <div style="background-color:#fafafa;border:1px solid #e4e4e7;border-radius:12px;padding:20px;margin:0 0 24px;">
              <p style="color:#0a0a0a;font-size:15px;margin:0 0 8px;"><strong>Location:</strong> ${data.location || "Remote"}</p>
              <p style="color:#0a0a0a;font-size:15px;margin:0 0 8px;"><strong>Work preference:</strong> ${data.workPreference || "—"}</p>
              <p style="color:#0a0a0a;font-size:15px;margin:0 0 8px;"><strong>Employment type:</strong> ${data.employmentType || "—"}</p>
              <p style="color:#0a0a0a;font-size:15px;margin:0;"><strong>Apply by:</strong> ${data.expiresAt || "—"}</p>
            </div>
            <p style="color:#52525b;font-size:14px;line-height:20px;margin:0 0 8px;">
              Log in to Wokka to review and apply to this opportunity.
            </p>
            <p style="color:#71717a;font-size:12px;line-height:20px;margin:0 0 8px;">
              You can opt out of job alert emails anytime in your notification preferences.
            </p>
          </div>
          <p style="color:#71717a;font-size:12px;text-align:center;margin:24px 0 0;">
            © ${data.year || new Date().getFullYear()} ${data.appName || "Wokka"}. All rights reserved.
          </p>
        </div>
      </body>
      </html>
    `,
  }),
};
