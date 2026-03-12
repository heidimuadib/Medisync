import { sendEmail } from './src/services/email.service.js';
import dotenv from 'dotenv';
dotenv.config();

async function test() {
  console.log('Testing Email Service Configuration...');
  console.log('Using HOST:', process.env.EMAIL_HOST || process.env.SMTP_HOST);
  console.log('Using PORT:', process.env.EMAIL_PORT || process.env.SMTP_PORT);
  console.log('Using USER:', process.env.EMAIL_USER || process.env.SMTP_USER);
  console.log('Using PASS:', (process.env.EMAIL_PASS || process.env.SMTP_PASS) ? '******' : 'MISSING');
  
  const success = await sendEmail({
    to: process.env.EMAIL_USER || process.env.SMTP_USER || '', // Send to yourself
    subject: 'Test Email from Medisync',
    html: '<h1>It works!</h1><p>Your email configuration is working correctly.</p>',
  });

  if (success) {
    console.log('SUCCESS! Test email sent successfully. Check your inbox.');
  } else {
    console.log('FAILED to send test email.');
  }
}

test();
