import { Platform } from 'react-native';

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
      // Mobile platforms - try to load expo-secure-store
      try {
        const SecureStoreModule = await import('expo-secure-store');
        this.secureStore = SecureStoreModule;
      } catch (error) {
        console.warn('expo-secure-store not available, using AsyncStorage fallback');
        // Fallback to AsyncStorage for mobile
        const AsyncStorage = await import('@react-native-async-storage/async-storage');
        this.secureStore = {
          getItemAsync: AsyncStorage.default.getItem,
          setItemAsync: AsyncStorage.default.setItem,
          deleteItemAsync: AsyncStorage.default.removeItem,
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
