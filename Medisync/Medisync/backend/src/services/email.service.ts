import { google } from 'googleapis';
import { config } from '../config/index.js';

interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

/**
 * Sends email using Gmail REST API (most reliable for Render/Cloud)
 * This avoids all SMTP port (587/465) timeout issues.
 */
const sendViaGmailAPI = async (options: EmailOptions): Promise<boolean> => {
  try {
    const user = process.env.SMTP_USER || process.env.EMAIL_USER;
    const from = process.env.FROM_EMAIL || user;
    
    // 🔒 EXPLICIT: Only use Web OAuth credentials for Gmail API sending.
    // The refresh token MUST belong to the same Web client — no fallback to native.
    const clientId = config.googleClientIdWeb;
    const clientSecret = config.googleClientSecretWeb;
    const refreshToken = config.googleRefreshToken;

    if (!clientId || !clientSecret || !refreshToken) {
      console.error('❌ Email config missing. Required: GOOGLE_CLIENT_ID_WEB, GOOGLE_CLIENT_SECRET_WEB, GOOGLE_REFRESH_TOKEN');
      return false;
    }

    const auth = new google.auth.OAuth2(clientId, clientSecret);
    auth.setCredentials({ refresh_token: refreshToken });

    const gmail = google.gmail({ version: 'v1', auth });

    // Create RFC 2822 formatted email
    const utf8Subject = `=?utf-8?B?${Buffer.from(options.subject).toString('base64')}?=`;
    const messageParts = [
      `From: ${from}`,
      `To: ${options.to}`,
      `Content-Type: text/html; charset=utf-8`,
      `MIME-Version: 1.0`,
      `Subject: ${utf8Subject}`,
      '',
      options.html,
    ];
    const message = messageParts.join('\n');

    // The body needs to be base64url encoded
    const encodedMessage = Buffer.from(message)
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');

    await gmail.users.messages.send({
      userId: 'me',
      requestBody: {
        raw: encodedMessage,
      },
    });

    console.log('✅ Email sent via Gmail REST API to:', options.to);
    return true;
  } catch (error: any) {
    console.error('❌ Gmail REST API Error:', error.message);
    return false;
  }
};

// Send email
export const sendEmail = async (options: EmailOptions): Promise<boolean> => {
  // We use the unified config to check for credentials
  // 🔒 Only proceed if the explicit Web OAuth credentials are present
  const hasCredentials = config.googleRefreshToken && 
    config.googleClientIdWeb && config.googleClientSecretWeb;

  if (hasCredentials) {
    return sendViaGmailAPI(options);
  }

  console.error('❌ Email configuration missing or incomplete in environment variables.');
  return false;
};




// Email verification template
export const sendVerificationEmail = async (email: string, token: string, firstName: string): Promise<boolean> => {
  const verificationUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/verify-email?token=${token}`;
  
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <title>Verify Your Email - GSY Pharma</title>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #3498db; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
        .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px; }
        .button { display: inline-block; background: #27ae60; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
        .code { background: #e9ecef; padding: 15px; border-radius: 5px; font-family: monospace; font-size: 18px; text-align: center; margin: 20px 0; }
        .footer { text-align: center; color: #666; font-size: 12px; margin-top: 20px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>🏥 GSY Pharma</h1>
          <h2>Email Verification</h2>
        </div>
        <div class="content">
          <p>Hello ${firstName},</p>
          <p>Thank you for signing up with GSY Pharma! Please verify your email address to complete your registration.</p>
          
          <p><strong>Your verification code is:</strong></p>
          <div class="code">${token}</div>
          
          <p>Alternatively, you can click the button below:</p>
          <a href="${verificationUrl}" class="button">Verify Email Address</a>
          
          <p><strong>This code will expire in 15 minutes.</strong></p>
          
          <p>If you didn't create an account with GSY Pharma, please ignore this email.</p>
          
          <p>Best regards,<br>The GSY Pharma Team</p>
        </div>
        <div class="footer">
          <p>This is an automated message, please do not reply to this email.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  return sendEmail({
    to: email,
    subject: 'Verify Your Email Address - GSY Pharma',
    html,
  });
};

// Password reset template
export const sendPasswordResetEmail = async (email: string, token: string, firstName: string): Promise<boolean> => {
  const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password?token=${token}`;
  
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <title>Reset Your Password - GSY Pharma</title>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #e74c3c; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
        .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px; }
        .button { display: inline-block; background: #e74c3c; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
        .code { background: #e9ecef; padding: 15px; border-radius: 5px; font-family: monospace; font-size: 18px; text-align: center; margin: 20px 0; }
        .footer { text-align: center; color: #666; font-size: 12px; margin-top: 20px; }
        .warning { background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>🏥 GSY Pharma</h1>
          <h2>Password Reset Request</h2>
        </div>
        <div class="content">
          <p>Hello ${firstName},</p>
          <p>We received a request to reset your password for your GSY Pharma account.</p>
          
          <p><strong>Your password reset code is:</strong></p>
          <div class="code">${token}</div>
          
          <p>Alternatively, you can click the button below:</p>
          <a href="${resetUrl}" class="button">Reset Password</a>
          
          <div class="warning">
            <strong>⚠️ Important:</strong>
            <ul>
              <li>This code will expire in 15 minutes</li>
              <li>If you didn't request this reset, please ignore this email</li>
              <li>Your password will remain unchanged until you complete the reset process</li>
            </ul>
          </div>
          
          <p>For your security, please don't share this code with anyone.</p>
          
          <p>Best regards,<br>The GSY Pharma Team</p>
        </div>
        <div class="footer">
          <p>This is an automated message, please do not reply to this email.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  return sendEmail({
    to: email,
    subject: 'Reset Your Password - GSY Pharma',
    html,
  });
};

// Generate secure random token
export const generateVerificationToken = (): string => {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
};

// Generate 6-digit numeric code
export const generateVerificationCode = (): string => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Appointment approval email template
export const sendAppointmentApprovalEmail = async (
  email: string,
  firstName: string,
  appointmentDate: string,
  appointmentTime: string | null,
  doctorName: string,
  doctorSpecialization: string | null,
  reasonForVisit: string | null
): Promise<boolean> => {
  // Format the appointment date nicely
  const dateObj = new Date(appointmentDate);
  const formattedDate = dateObj.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const timeDisplay = appointmentTime ? ` (between ${appointmentTime})` : '';

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <title>Appointment Approved - GSY Pharma</title>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #27ae60; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
        .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px; }
        .info-box { background: white; border-left: 4px solid #27ae60; padding: 15px; margin: 20px 0; }
        .info-row { margin: 10px 0; }
        .info-label { font-weight: bold; color: #555; }
        .info-value { color: #333; margin-left: 10px; }
        .button { display: inline-block; background: #27ae60; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
        .footer { text-align: center; color: #666; font-size: 12px; margin-top: 20px; }
        .success-icon { font-size: 48px; text-align: center; margin: 20px 0; }
        .reminder { background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>🏥 GSY Pharma</h1>
          <h2>Appointment Approved!</h2>
        </div>
        <div class="content">
          <div class="success-icon">✅</div>
          <p>Hello ${firstName},</p>
          <p>Great news! Your appointment request has been <strong>approved</strong> by our staff.</p>
          
          <div class="info-box">
            <h3 style="margin-top: 0; color: #27ae60;">Appointment Details</h3>
            <div class="info-row">
              <span class="info-label">Date:</span>
              <span class="info-value">${formattedDate}${timeDisplay}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Doctor:</span>
              <span class="info-value">Dr. ${doctorName}${doctorSpecialization ? ` - ${doctorSpecialization}` : ''}</span>
            </div>
            ${reasonForVisit ? `
            <div class="info-row">
              <span class="info-label">Reason for Visit:</span>
              <span class="info-value">${reasonForVisit}</span>
            </div>
            ` : ''}
          </div>

          <div class="reminder">
            <strong>📋 Important Reminders:</strong>
            <ul style="margin: 10px 0; padding-left: 20px;">
              <li>Please arrive at least 10-15 minutes before your scheduled appointment time</li>
              <li>Bring a valid ID and any relevant medical records or insurance information</li>
              <li>If you need to reschedule or cancel, please contact us at least 24 hours in advance</li>
              <li>If this is your first visit, please complete any required registration forms beforehand</li>
            </ul>
          </div>

          <p>We look forward to seeing you on ${formattedDate}${timeDisplay}.</p>
          
          <p>If you have any questions or need to make changes to your appointment, please don't hesitate to contact us.</p>
          
          <p>Best regards,<br>The GSY Pharma Team</p>
        </div>
        <div class="footer">
          <p>This is an automated message, please do not reply to this email.</p>
          <p>For inquiries, please contact our support team.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  return sendEmail({
    to: email,
    subject: `Appointment Approved - ${formattedDate}${timeDisplay} - GSY Pharma`,
    html,
  });
};
