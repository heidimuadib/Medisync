import admin from 'firebase-admin';
import path from 'path';
import { fileURLToPath } from 'url';

// Fix for __dirname in ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const serviceAccountPath = path.resolve(__dirname, '../../serviceAccountKey.json');

// Only initialize once (to support hot-reload in dev)
if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccountPath)
  });
}

export async function sendPushNotification(
  deviceToken: string,
  title: string,
  body: string,
  data: Record<string, string> = {}
) {
  console.log('🔥 FCM: Attempting to send push notification:', {
    deviceToken: deviceToken?.substring(0, 20) + '...',
    title,
    body,
    data
  });

  const message = {
    token: deviceToken,
    notification: {
      title,
      body
    },
    data
  };
  
  try {
    const response = await admin.messaging().send(message);
    console.log('✅ FCM: Push notification sent successfully:', response);
    return {success: true, response};
  } catch (error) {
    console.error('❌ FCM: Push notification failed:', error);
    return {success: false, error};
  }
}
