import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Standard cross-platform secure storage implementation
export class SecureStorage {
  private static instance: SecureStorage;
  private secureStore: any = null;

  private constructor() {
    this.initializeSecureStore();
  }

  public static getInstance(): SecureStorage {
    if (!SecureStorage.instance) {
      SecureStorage.instance = new SecureStorage();
    }
    return SecureStorage.instance;
  }

  private async initializeSecureStore() {
    if (Platform.OS === 'web') {
      // Web platform - use localStorage
      this.secureStore = {
        getItemAsync: (key: string) => Promise.resolve(localStorage.getItem(key)),
        setItemAsync: (key: string, value: string) => Promise.resolve(localStorage.setItem(key, value)),
        deleteItemAsync: (key: string) => Promise.resolve(localStorage.removeItem(key)),
      };
    } else {
      // Mobile platforms - prefer expo-secure-store, fallback to AsyncStorage
      if (SecureStore && typeof (SecureStore as any).getItemAsync === 'function') {
        this.secureStore = SecureStore as any;
      } else {
        console.warn('expo-secure-store not available, using AsyncStorage fallback');
        this.secureStore = {
          getItemAsync: AsyncStorage.getItem,
          setItemAsync: AsyncStorage.setItem,
          deleteItemAsync: AsyncStorage.removeItem,
        };
      }
    }
  }

  async getItem(key: string): Promise<string | null> {
    if (!this.secureStore) {
      await this.initializeSecureStore();
    }
    return this.secureStore.getItemAsync(key);
  }

  async setItem(key: string, value: string): Promise<void> {
    if (!this.secureStore) {
      await this.initializeSecureStore();
    }
    return this.secureStore.setItemAsync(key, value);
  }

  async removeItem(key: string): Promise<void> {
    if (!this.secureStore) {
      await this.initializeSecureStore();
    }
    return this.secureStore.deleteItemAsync(key);
  }
}

// Export singleton instance
export const secureStorage = SecureStorage.getInstance();

// Export convenience function for getting token
export async function getToken(): Promise<string | null> {
  return await secureStorage.getItem('access_token');
}
