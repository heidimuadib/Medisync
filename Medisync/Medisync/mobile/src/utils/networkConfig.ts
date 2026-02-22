import Constants from 'expo-constants';
import { Platform } from 'react-native';

// --- Platform Detection ---
const isWeb = Platform.OS === 'web';
const isMobile = Platform.OS === 'ios' || Platform.OS === 'android';

// --- Safe Network IP Detection ---
const getNetworkIP = (): string => {
  try {
    // For web environment, safely get IP from current location
    if (isWeb && typeof window !== 'undefined' && window.location) {
      const hostname = window.location.hostname;
      
      // If we're on localhost, try to detect the real IP
      if (hostname === 'localhost' || hostname === '127.0.0.1') {
        return 'localhost';
      }
      
      // If we're on a network IP, use it
      return hostname;
    }
    
    // For mobile, use Expo logic with multiple fallbacks
    if (isMobile) {
      // Check if the expoConfig is available (modern Expo versions)
      if (Constants.expoConfig?.hostUri) {
        const hostUri = Constants.expoConfig.hostUri;
        if (hostUri && typeof hostUri === 'string') {
          const ip = hostUri.split(':')[0];
          if (ip && ip !== 'localhost' && ip !== '127.0.0.1') {
            return ip;
          }
        }
      }
      
      // Fallback for older Expo manifest formats
      if (Constants.manifest && 'debuggerHost' in Constants.manifest) {
        const debuggerHost = (Constants.manifest as any).debuggerHost;
        if (debuggerHost && typeof debuggerHost === 'string') {
          const ip = debuggerHost.split(':')[0];
          if (ip && ip !== 'localhost' && ip !== '127.0.0.1') {
            return ip;
          }
        }
      }
      
      // Additional fallback for development builds
      if (__DEV__) {
        // Try to get from Constants.manifest2 if available
        if (Constants.manifest2?.extra?.expoGo?.debuggerHost) {
          const debuggerHost = Constants.manifest2.extra.expoGo.debuggerHost;
          if (debuggerHost && typeof debuggerHost === 'string') {
            const ip = debuggerHost.split(':')[0];
            if (ip && ip !== 'localhost' && ip !== '127.0.0.1') {
              return ip;
            }
          }
        }
      }
      
      // Try to detect from Expo development server
      if (Constants.expoConfig?.hostUri) {
        const hostUri = Constants.expoConfig.hostUri;
        if (hostUri && typeof hostUri === 'string') {
          const ip = hostUri.split(':')[0];
          return ip;
        }
      }
    }
    
    // Final fallback
    return 'localhost';
  } catch (error) {
    return 'localhost';
  }
};

// The dynamically determined IP address of your development machine
const LOCAL_IP = getNetworkIP();

// Prefer explicit config via Expo extra or env vars when available
const getExplicitBackendBaseUrl = (): string | null => {
  try {
    // Expo extra (app.json/app.config.js): { extra: { apiBaseUrl: "http://<ip>:3001" } }
    const extraBaseUrl = (Constants?.expoConfig as any)?.extra?.apiBaseUrl as string | undefined;
    if (extraBaseUrl && typeof extraBaseUrl === 'string') {
      return extraBaseUrl;
    }

    // Public env var available at runtime in EAS Dev/Build
    const envBaseUrl = (process as any)?.env?.EXPO_PUBLIC_API_BASE_URL as string | undefined;
    if (envBaseUrl && typeof envBaseUrl === 'string') {
      return envBaseUrl;
    }
  } catch {}
  return null;
};

const DEFAULT_PROD_BASE = 'https://medisync-production-4d43.up.railway.app';
const DEFAULT_LOCAL_BASE = 'http://10.23.228.86:3001';

// --- Network Configuration ---
export const getNetworkConfig = () => {
  try {
    // Optional env toggle: set EXPO_PUBLIC_USE_LOCAL=true to force local base
    const useLocal = (process as any)?.env?.EXPO_PUBLIC_USE_LOCAL === 'true';
    const localOverride = (process as any)?.env?.EXPO_PUBLIC_LOCAL_BASE_URL as string | undefined;

    // If running on web and no explicit override, default to production backend
    const explicit =
      getExplicitBackendBaseUrl()
      || (isWeb ? DEFAULT_PROD_BASE : (useLocal !== false ? (localOverride || DEFAULT_LOCAL_BASE) : DEFAULT_PROD_BASE));
    if (explicit) {
      try {
        const url = new URL(explicit);
        const isLocalhost = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
        const isMobile = Platform.OS === 'ios' || Platform.OS === 'android';
        // On mobile devices, localhost does not reach the dev machine; ignore explicit localhost
        if (!(isMobile && isLocalhost)) {
          return {
            backendUrl: explicit.replace(/\/$/, ''),
            socketUrl: explicit.replace(/\/$/, ''),
          };
        }
      } catch {
        // If URL parsing fails, fall back to auto-detection
      }
    }

    if (isWeb) {
      // For web development, safely use the current hostname
      let hostname = 'localhost';
      let port = '3001'; // Backend port
      
      if (typeof window !== 'undefined' && window.location) {
        hostname = window.location.hostname;
      }
      
      let backendUrl;
      if (hostname === 'localhost' || hostname === '127.0.0.1') {
        // If on localhost, use localhost for backend
        backendUrl = `http://localhost:${port}`;
      } else {
        // If on network IP, use that IP for backend
        backendUrl = `http://${hostname}:${port}`;
      }
      
      return {
        backendUrl,
        socketUrl: backendUrl,
      };
    }
    
    // For mobile, use smart fallback system
    const backendIP = getSmartFallbackIP();
    // Handle emulators and avoid localhost on device
    let resolvedHost = backendIP;
    if (Platform.OS === 'android' && (backendIP === 'localhost' || backendIP === '127.0.0.1')) {
      // Android emulator maps host machine to 10.0.2.2
      resolvedHost = '10.0.2.2';
    }
    if (Platform.OS === 'ios' && (backendIP === 'localhost' || backendIP === '127.0.0.1')) {
      // iOS simulator can use localhost, real device cannot (should set explicit URL)
      resolvedHost = 'localhost';
    }
    const mobileBackendUrl = `http://${resolvedHost}:3001`;
    
    return {
      backendUrl: mobileBackendUrl,
      socketUrl: mobileBackendUrl,
    };
  } catch (error) {
    const fallbackIP = getSmartFallbackIP();
    return {
      backendUrl: `http://${fallbackIP}:3001`,
      socketUrl: `http://${fallbackIP}:3001`,
    };
  }
};

// --- Convenience Functions ---
export const getBackendUrl = () => {
  try {
    return getNetworkConfig().backendUrl;
  } catch (error) {
    const fallbackIP = getSmartFallbackIP();
    // Emulator-safe fallback
    if (Platform.OS === 'android' && (fallbackIP === 'localhost' || fallbackIP === '127.0.0.1')) {
      return 'http://10.0.2.2:3001';
    }
    return `http://${fallbackIP}:3001`;
  }
};

export const getSocketUrl = () => {
  try {
    return getNetworkConfig().socketUrl;
  } catch (error) {
    const fallbackIP = getSmartFallbackIP();
    return `http://${fallbackIP}:3001`;
  }
};

export const getApiUrl = (endpoint: string) => {
  try {
    const backendUrl = getBackendUrl();
    // If backendUrl already includes /api, strip it to avoid /api/api
    const baseSansApi = backendUrl.replace(/\/+$/, '').replace(/\/api$/, '');
    const cleanedBase = baseSansApi;
    const cleanedEndpoint = (endpoint.startsWith('/') ? endpoint : `/${endpoint}`).replace(/^\/+/, '/');
    // Build and collapse double slashes without breaking protocol
    let apiUrl = `${cleanedBase}/api${cleanedEndpoint}`;
    const protocolPlaceholder = '___PROTO___';
    apiUrl = apiUrl.replace(/^https?:\/\//, (m) => m.replace('://', protocolPlaceholder));
    apiUrl = apiUrl.replace(/\/{2,}/g, '/');
    apiUrl = apiUrl.replace(protocolPlaceholder, '://');
    // Safety: fix common double-"u" typo in upload-audio
    if (apiUrl.includes('upload-auudio')) {
      apiUrl = apiUrl.replace('upload-auudio', 'upload-audio');
    }
    return apiUrl;
  } catch (error) {
    const fallbackIP = getSmartFallbackIP();
    return `http://${fallbackIP}:3001/api${endpoint}`;
  }
};


// --- Manual IP Override (for when auto-detection fails) ---
let manualBackendIP: string | null = null;

export const setManualBackendIP = (ip: string) => {
  manualBackendIP = ip;
};

export const getManualBackendIP = (): string | null => {
  return manualBackendIP;
};

// --- Smart Fallback IP Detection ---
const getSmartFallbackIP = (): string => {
  // Priority order: manual override > detected IP > common fallbacks
  if (manualBackendIP) {
    return manualBackendIP;
  }
  
  if (LOCAL_IP && LOCAL_IP !== 'localhost' && LOCAL_IP !== '127.0.0.1') {
    return LOCAL_IP;
  }
  
  // Try to detect from current network context
  const detectedIP = getNetworkIP();
  if (detectedIP && detectedIP !== 'localhost' && detectedIP !== '127.0.0.1') {
    return detectedIP;
  }
  
  // Common development IPs as last resort
  const commonIPs = ['10.58.225.86', '192.168.1.100', '192.168.0.100', 'localhost'];
  return 'localhost';
};


// --- Debug Information ---
export const getDebugInfo = () => {
  const debugInfo = {
    platform: Platform.OS,
    isMobile,
    localIP: LOCAL_IP,
    manualIP: manualBackendIP,
    smartFallbackIP: getSmartFallbackIP(),
    backendUrl: getBackendUrl(),
    socketUrl: getSocketUrl(),
  };
  return debugInfo;
};

// --- Quick Network Test ---
export const testNetworkConnection = async (): Promise<{ success: boolean; error?: string; url: string }> => {
  const url = getBackendUrl();
  try {
    // Create an AbortController for timeout functionality
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout
    
    const response = await fetch(`${url}/api/health`, { 
      method: 'GET',
      signal: controller.signal
    });
    
    clearTimeout(timeoutId);
    return { success: response.ok, url };
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      return { 
        success: false, 
        error: 'Connection timeout after 5 seconds',
        url 
      };
    }
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error',
      url 
    };
  }
};

// --- Auto-detect and set best IP ---
export const autoDetectAndSetIP = async (): Promise<{ success: boolean; detectedIP?: string; error?: string }> => {
  try {
    // Get the current detected IP
    const detectedIP = getSmartFallbackIP();
    
    // Test the connection
    const testResult = await testNetworkConnection();
    
    if (testResult.success) {
      return { success: true, detectedIP };
    } else {
      return { 
        success: false, 
        error: 'Could not connect to backend with detected IP',
        detectedIP 
      };
    }
  } catch (error) {
    console.error('NetworkConfig: Auto-detection error:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    };
  }
};
