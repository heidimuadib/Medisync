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
      console.log('🔔 [NOTIFICATION DEBUG] Starting notification initialization...');
      console.log('🔔 [NOTIFICATION DEBUG] Device.isDevice:', Device.isDevice);
      console.log('🔔 [NOTIFICATION DEBUG] Platform.OS:', Platform.OS);
      
      // Request permissions
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      
      console.log('🔔 [NOTIFICATION DEBUG] Existing permission status:', existingStatus);
      
      if (existingStatus !== 'granted') {
        console.log('🔔 [NOTIFICATION DEBUG] Requesting permissions...');
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
        console.log('🔔 [NOTIFICATION DEBUG] New permission status:', status);
      }
      
      if (finalStatus !== 'granted') {
        console.log('❌ [NOTIFICATION DEBUG] Failed to get push token for push notification! Permission denied.');
        return;
      }

      console.log('✅ [NOTIFICATION DEBUG] Permissions granted, proceeding with token generation...');

      // Get push token(s) (dev builds)
      if (Device.isDevice) {
        console.log('🔔 [NOTIFICATION DEBUG] Physical device detected, getting Expo and FCM tokens...');
        try {
          const token = await Notifications.getExpoPushTokenAsync({
            projectId: 'cf0df5bc-ab33-41a0-970f-1a42583efecc', // Your actual Expo project ID
          });
          this.expoPushToken = token.data;
          console.log('✅ [NOTIFICATION DEBUG] Expo push token received:', this.expoPushToken);
          
          // Store token in secure storage
          await secureStorage.setItem('expo_push_token', this.expoPushToken);
          console.log('✅ [NOTIFICATION DEBUG] Token stored in secure storage');
          
          // Try to get native FCM token (Android)
          try {
            const fcm = await Notifications.getDevicePushTokenAsync();
            this.fcmToken = (fcm as any)?.data || null;
            if (this.fcmToken) {
              await secureStorage.setItem('fcm_token', this.fcmToken);
              console.log('✅ [NOTIFICATION DEBUG] FCM token received:', this.fcmToken);
            }
          } catch (fcmErr) {
            console.log('ℹ️ [NOTIFICATION DEBUG] Could not get native FCM token (may be iOS/Expo Go):', fcmErr);
          }

          // Send token to backend
          console.log('🔔 [NOTIFICATION DEBUG] Sending token to backend...');
          await this.sendTokenToBackend();
        } catch (error) {
          console.log('❌ [NOTIFICATION DEBUG] Push token not available:', error);
          console.log('❌ [NOTIFICATION DEBUG] Error details:', JSON.stringify(error, null, 2));
        }
      } else {
        console.log('❌ [NOTIFICATION DEBUG] Not a physical device, cannot get push token');
        // For testing purposes, create a mock token for web
        if (Platform.OS === 'web') {
          this.expoPushToken = 'ExponentPushToken[web-test-token-' + Date.now() + ']';
          console.log('🔔 [NOTIFICATION DEBUG] Using mock push token for web testing:', this.expoPushToken);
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
          console.log('Could not set notification channel (likely Expo Go):', error);
        }
      }
    } catch (error) {
      console.error('Error initializing notifications:', error);
    }
  }

  // Send push token to backend
  private async sendTokenToBackend(): Promise<void> {
    try {
      console.log('🔔 [TOKEN DEBUG] Starting sendTokenToBackend...');
      
      const token = await secureStorage.getItem('access_token');
      console.log('🔔 [TOKEN DEBUG] Access token exists:', !!token);
      console.log('🔔 [TOKEN DEBUG] Expo token exists:', !!this.expoPushToken);
      console.log('🔔 [TOKEN DEBUG] FCM token exists:', !!this.fcmToken);
      
      if (!token || (!this.expoPushToken && !this.fcmToken)) {
        console.log('❌ [TOKEN DEBUG] No access token or push token available');
        console.log('❌ [TOKEN DEBUG] Access token:', token ? 'exists' : 'missing');
        console.log('❌ [TOKEN DEBUG] Expo token:', this.expoPushToken ? 'exists' : 'missing');
        console.log('❌ [TOKEN DEBUG] FCM token:', this.fcmToken ? 'exists' : 'missing');
        return;
      }

      const apiUrl = getApiUrl('/notifications/register-token');
      console.log('🔔 [TOKEN DEBUG] Sending to URL:', apiUrl);
      if (this.expoPushToken) console.log('🔔 [TOKEN DEBUG] Expo token (first 20):', this.expoPushToken.substring(0, 20) + '...');
      if (this.fcmToken) console.log('🔔 [TOKEN DEBUG] FCM token (first 20):', this.fcmToken.substring(0, 20) + '...');
      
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
      
      console.log('✅ [TOKEN DEBUG] Push token sent to backend successfully');
      console.log('✅ [TOKEN DEBUG] Response status:', response.status);
      console.log('✅ [TOKEN DEBUG] Response data:', response.data);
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
      console.log('🔔 [TOKEN DEBUG] Ensuring token is sent to backend...');
      
      // Check if we have a stored token
      const storedToken = await secureStorage.getItem('expo_push_token');
      if (storedToken) {
        this.expoPushToken = storedToken;
        console.log('🔔 [TOKEN DEBUG] Found stored token, sending to backend...');
        await this.sendTokenToBackend();
      } else {
        console.log('🔔 [TOKEN DEBUG] No stored token found, initializing notifications...');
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
      console.log('🔔 Attempting to schedule notification:', { title, body, data });
      const identifier = await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
          data,
          sound: 'default',
        },
        trigger: trigger || null, // null means send immediately
      });
      console.log('✅ Local notification scheduled successfully:', identifier);
      return identifier;
    } catch (error) {
      console.error('❌ Error scheduling local notification (falling back to console):', error);
      // Fallback: just log the notification for Expo Go
      console.log('🔔 NOTIFICATION:', title, '-', body);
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
}

export default NotificationService.getInstance();
