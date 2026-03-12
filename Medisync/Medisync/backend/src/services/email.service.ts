import nodemailer from 'nodemailer';
import { config } from '../config/index.js';

interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

// Create transporter
const createTransporter = async () => {
  const user = process.env.SMTP_USER || process.env.EMAIL_USER;

  if (process.env.NODE_ENV !== 'production') {
    console.log(`[SMTP Debug] Creating transporter for ${user}`);
  }

  // Use OAuth2 if refresh token is available - THIS BYPASSES PORT 587 TIMEOUTS
  if (process.env.GOOGLE_REFRESH_TOKEN && process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[SMTP Debug] Using Gmail Service with OAuth2 for ${user}`);
    }
    return nodemailer.createTransport({
      service: 'gmail',
      auth: {
        type: 'OAuth2',
        user,
        clientId: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        refreshToken: process.env.GOOGLE_REFRESH_TOKEN,
      },
    });
  }

  // Fallback to standard SMTP for non-Gmail or simple setups
  const host = process.env.SMTP_HOST || process.env.EMAIL_HOST || 'smtp.gmail.com';
  const port = parseInt(process.env.SMTP_PORT || process.env.EMAIL_PORT || '587');
  const pass = process.env.SMTP_PASS || process.env.EMAIL_PASS;

  if (process.env.NODE_ENV !== 'production') {
    console.log(`[SMTP Debug] Using fallback SMTP for ${host}:${port}`);
  }
  return nodemailer.createTransport({
    host,
    port,
    secure: (port === 465),
    auth: {
      user,
      pass,
    },
  });
};



// Send email
export const sendEmail = async (options: EmailOptions): Promise<boolean> => {
  try {
    const host = process.env.SMTP_HOST || process.env.EMAIL_HOST;
    const user = process.env.SMTP_USER || process.env.EMAIL_USER;
    const pass = process.env.SMTP_PASS || process.env.EMAIL_PASS;
    const from = process.env.FROM_EMAIL || user;

    // Check if configuration exists
    const isOAuth = !!(process.env.GOOGLE_REFRESH_TOKEN && process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
    if (!user || (!pass && !isOAuth) || !from) {
      console.error('Email configuration missing. Please check your environment variables.');
      return false;
    }

    const transporter = await createTransporter();
    
    const mailOptions = {
      from: from,
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text || options.html.replace(/<[^>]*>/g, ''), // Strip HTML for text version
    };

    const info = await transporter.sendMail(mailOptions);
    
    console.log('Email sent successfully to:', options.to, 'Message ID:', info.messageId);
    return true;
  } catch (error: any) {
    const host = process.env.SMTP_HOST || process.env.EMAIL_HOST;
    const port = process.env.SMTP_PORT || process.env.EMAIL_PORT || '587';
    
    console.error('❌ Failed to send email full error:', error);
    console.error('❌ Failed to send email summary:', {
      error: error.message,
      code: error.code,
      response: error.response,
      attemptedHost: host,
      attemptedPort: port,
      command: error.command
    });
    return false;
  }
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
      <title>Verify Your Email - MediSync</title>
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
          <h1>🏥 MediSync</h1>
          <h2>Email Verification</h2>
        </div>
        <div class="content">
          <p>Hello ${firstName},</p>
          <p>Thank you for signing up with MediSync! Please verify your email address to complete your registration.</p>
          
          <p><strong>Your verification code is:</strong></p>
          <div class="code">${token}</div>
          
          <p>Alternatively, you can click the button below:</p>
          <a href="${verificationUrl}" class="button">Verify Email Address</a>
          
          <p><strong>This code will expire in 15 minutes.</strong></p>
          
          <p>If you didn't create an account with MediSync, please ignore this email.</p>
          
          <p>Best regards,<br>The MediSync Team</p>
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
    subject: 'Verify Your Email Address - MediSync',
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
      <title>Reset Your Password - MediSync</title>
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
          <h1>🏥 MediSync</h1>
          <h2>Password Reset Request</h2>
        </div>
        <div class="content">
          <p>Hello ${firstName},</p>
          <p>We received a request to reset your password for your MediSync account.</p>
          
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
          
          <p>Best regards,<br>The MediSync Team</p>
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
    subject: 'Reset Your Password - MediSync',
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
      <title>Appointment Approved - MediSync</title>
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
          <h1>🏥 MediSync</h1>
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
          
          <p>Best regards,<br>The MediSync Team</p>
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
    subject: `Appointment Approved - ${formattedDate}${timeDisplay} - MediSync`,
    html,
  });
};
