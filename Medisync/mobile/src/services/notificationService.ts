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
        console.log('Failed to get push token for push notification!');
        return;
      }

      // Get push token (only works in development builds, not Expo Go)
      if (Device.isDevice) {
        try {
          const token = await Notifications.getExpoPushTokenAsync({
            projectId: 'cf0df5bc-ab33-41a0-970f-1a42583efecc', // Your actual Expo project ID
          });
          this.expoPushToken = token.data;
          console.log('Expo push token:', this.expoPushToken);
          
          // Store token in secure storage
          await secureStorage.setItem('expo_push_token', this.expoPushToken);
          
          // Send token to backend
          await this.sendTokenToBackend();
        } catch (error) {
          console.log('Push token not available (likely running in Expo Go):', error);
          // This is expected in Expo Go - push notifications won't work but local notifications will
        }
      } else {
        console.log('Must use physical device for Push Notifications');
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
      const token = await secureStorage.getItem('access_token');
      if (!token || !this.expoPushToken) {
        console.log('No access token or push token available');
        return;
      }

      console.log('Sending push token to backend:', this.expoPushToken);
      await axios.post(
        getApiUrl('/notifications/register-token'),
        { push_token: this.expoPushToken },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      console.log('✅ Push token sent to backend successfully');
    } catch (error) {
      console.error('❌ Error sending push token to backend:', error);
    }
  }

  // Manually send push token to backend (useful for retry)
  public async sendTokenToBackendManually(): Promise<void> {
    await this.sendTokenToBackend();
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
