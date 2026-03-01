import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * cacheStorage
 * A simple utility wrapper around AsyncStorage (Native) and localStorage (Web)
 * specifically for caching large non-sensitive JSON blobs (like chat history).
 * 
 * We do NOT use SecureStore for this because Expo SecureStore (Android) has a 
 * strict 2048-byte limit and will silently fail or crash when caching large arrays.
 */
export const cacheStorage = {
    getItem: async (key: string): Promise<string | null> => {
        try {
            if (Platform.OS === 'web') {
                return localStorage.getItem(key);
            }
            return await AsyncStorage.getItem(key);
        } catch {
            return null;
        }
    },

    setItem: async (key: string, value: string): Promise<void> => {
        try {
            if (Platform.OS === 'web') {
                localStorage.setItem(key, value);
            } else {
                await AsyncStorage.setItem(key, value);
            }
        } catch {
            // Ignore disk full / serialization errors
        }
    },

    removeItem: async (key: string): Promise<void> => {
        try {
            if (Platform.OS === 'web') {
                localStorage.removeItem(key);
            } else {
                await AsyncStorage.removeItem(key);
            }
        } catch { }
    }
};
