import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { secureStorage } from '../utils/secureStorage';
import axios from 'axios';
import { getApiUrl } from '../utils/networkConfig';

// Configure notification behavior
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export class NotificationService {
  private static instance: NotificationService;
  private expoPushToken: string | null = null;
  private fcmToken: string | null = null;

  private constructor() {}

  public static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  // Initialize notifications
  public async initialize(): Promise<void> {
    try {
      // Request permissions
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      
      if (finalStatus !== 'granted') {
        return;
      }

      // Get push token(s) (dev builds)
      if (Device.isDevice) {
        try {
          const token = await Notifications.getExpoPushTokenAsync({
            projectId: 'cf0df5bc-ab33-41a0-970f-1a42583efecc', // Your actual Expo project ID
          });
          this.expoPushToken = token.data;
          
          // Store token in secure storage
          await secureStorage.setItem('expo_push_token', this.expoPushToken);
          
          // Try to get native FCM token (Android)
          try {
            const fcm = await Notifications.getDevicePushTokenAsync();
            this.fcmToken = (fcm as any)?.data || null;
            if (this.fcmToken) {
              await secureStorage.setItem('fcm_token', this.fcmToken);
            }
          } catch (fcmErr) {
            console.error('Error obtaining native FCM token:', fcmErr);
          }

          // Send token to backend
          await this.sendTokenToBackend();
        } catch (error) {
          console.error('Push token not available:', error);
        }
      } else {
        // For testing purposes, create a mock token for web
        if (Platform.OS === 'web') {
          this.expoPushToken = 'ExponentPushToken[web-test-token-' + Date.now() + ']';
          await secureStorage.setItem('expo_push_token', this.expoPushToken);
          await this.sendTokenToBackend();
        }
      }

      // Configure notification channels for Android
      if (Platform.OS === 'android') {
        try {
          await Notifications.setNotificationChannelAsync('default', {
            name: 'default',
            importance: Notifications.AndroidImportance.MAX,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: '#FF231F7C',
          });
        } catch (error) {
          console.error('Could not set notification channel (likely Expo Go):', error);
        }
      }
    } catch (error) {
      console.error('Error initializing notifications:', error);
    }
  }

  // Send push token to backend
  private async sendTokenToBackend(): Promise<void> {
    try {
      const token = await secureStorage.getItem('access_token');
      if (!token || (!this.expoPushToken && !this.fcmToken)) {
        return;
      }

      const apiUrl = getApiUrl('/notifications/register-token');
      
      // Prefer registering FCM token if available, else Expo token
      let response;
      if (this.fcmToken) {
        response = await axios.post(
          apiUrl,
          { push_token: this.fcmToken, platform: Platform.OS, token_type: 'fcm' },
          { headers: { Authorization: `Bearer ${token}` } }
        );
      }
      if (this.expoPushToken) {
        response = await axios.post(
          apiUrl,
          { push_token: this.expoPushToken, platform: Platform.OS, token_type: 'expo' },
          { headers: { Authorization: `Bearer ${token}` } }
        );
      }
      
    } catch (error: any) {
      console.error('❌ [TOKEN DEBUG] Error sending push token to backend:', error);
      console.error('❌ [TOKEN DEBUG] Error message:', error.message);
      console.error('❌ [TOKEN DEBUG] Error response:', error.response?.data);
      console.error('❌ [TOKEN DEBUG] Error status:', error.response?.status);
    }
  }

  // Manually send push token to backend (useful for retry)
  public async sendTokenToBackendManually(): Promise<void> {
    await this.sendTokenToBackend();
  }

  // Ensure token is sent to backend (call this on app startup and login)
  public async ensureTokenSent(): Promise<void> {
    try {
      // Check if we have a stored token
      const storedToken = await secureStorage.getItem('expo_push_token');
      if (storedToken) {
        this.expoPushToken = storedToken;
        await this.sendTokenToBackend();
      } else {
        await this.initialize();
      }
    } catch (error) {
      console.error('❌ [TOKEN DEBUG] Error ensuring token is sent:', error);
    }
  }

  // Schedule local notification
  public async scheduleLocalNotification(
    title: string,
    body: string,
    data?: any,
    trigger?: Notifications.NotificationTriggerInput
  ): Promise<string> {
    try {
      const identifier = await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
          data,
          sound: 'default',
        },
        trigger: trigger || null, // null means send immediately
      });
      return identifier;
    } catch (error) {
      console.error('❌ Error scheduling local notification (falling back to console):', error);
      return 'fallback';
    }
  }

  // Cancel notification
  public async cancelNotification(identifier: string): Promise<void> {
    try {
      await Notifications.cancelScheduledNotificationAsync(identifier);
    } catch (error) {
      console.error('Error canceling notification:', error);
    }
  }

  // Cancel all notifications
  public async cancelAllNotifications(): Promise<void> {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
    } catch (error) {
      console.error('Error canceling all notifications:', error);
    }
  }

  // Get notification permissions status
  public async getPermissionsStatus(): Promise<Notifications.NotificationPermissionsStatus> {
    return await Notifications.getPermissionsAsync();
  }

  // Add notification received listener
  public addNotificationReceivedListener(
    listener: (notification: Notifications.Notification) => void
  ): Notifications.Subscription {
    return Notifications.addNotificationReceivedListener(listener);
  }

  // Add notification response received listener
  public addNotificationResponseReceivedListener(
    listener: (response: Notifications.NotificationResponse) => void
  ): Notifications.Subscription {
    return Notifications.addNotificationResponseReceivedListener(listener);
  }

  // Get push token
  public getPushToken(): string | null {
    return this.expoPushToken;
  }

  // Static helper to sanitize notification messages (Remove time info if it only has a date)
  public static sanitizeMessage(message: string): string {
    if (!message) return '';
    
    // 1. Remove specific time components that appear in backend timestamps
    // Catch patterns like "00:00", "00:00:00", "GMT", "UTC", etc.
    let sanitized = message.replace(/\s+\d{1,2}:\d{2}(?::\d{2})?\s*(?:AM|PM|am|pm|GMT|UTC)?/gi, '');
    sanitized = sanitized.replace(/\s+(?:GMT|UTC)\b/gi, '');
    
    // 2. Remove time patterns (HH:MM AM/PM) with common prefixes
    const timeRegex = /\s+(?:at|on|for|time:?)\s+\d{1,2}:\d{2}\s*(?:AM|PM|am|pm)?/gi;
    sanitized = sanitized.replace(timeRegex, '');
    
    // 3. Catch loose time strings (HH:MM or HH:MM AM/PM)
    sanitized = sanitized.replace(/\b\d{1,2}:\d{2}\s*(?:AM|PM|am|pm)?\b/gi, '');
    
    // 4. Remove exact UTC/GMT markers, timezone bracket expressions, and offsets
    sanitized = sanitized.replace(/\s*\+\d{4}\b/g, ''); // Remove +0000
    sanitized = sanitized.replace(/\s*\(Coordinated Universal Time\)/gi, '');
    sanitized = sanitized.replace(/Coordinated Time:?.*$/gi, '');
    
    // 5. Cleanup trailing prepositions left at the end
    sanitized = sanitized.replace(/\s+(?:at|for|on|time:?)\.?\s*$/gi, '.');
    
    // 6. Normalize whitespace
    sanitized = sanitized.replace(/\s{2,}/g, ' ').trim();
    
    // 7. Ensure proper punctuation
    sanitized = sanitized.replace(/[,:]\s*$/, '');
    if (sanitized && !sanitized.endsWith('.') && !sanitized.endsWith('!') && !sanitized.endsWith('?')) {
      sanitized += '.';
    }
    
    return sanitized;
  }
}

const serviceInstance = NotificationService.getInstance();
export default serviceInstance;
