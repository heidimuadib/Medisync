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
    
    // For mobile, use Expo logic
    if (isMobile) {
      // Check if the expoConfig is available (modern Expo versions)
      if (Constants.expoConfig?.hostUri) {
        const hostUri = Constants.expoConfig.hostUri;
        if (hostUri && typeof hostUri === 'string') {
          return hostUri.split(':')[0];
        }
      }
      
      // Fallback for older Expo manifest formats
      if (Constants.manifest?.debuggerHost) {
        const debuggerHost = Constants.manifest.debuggerHost;
        if (debuggerHost && typeof debuggerHost === 'string') {
          return debuggerHost.split(':')[0];
        }
      }
      
      // Additional fallback for development builds
      if (__DEV__) {
        // Try to get from Constants.manifest2 if available
        if (Constants.manifest2?.extra?.expoGo?.debuggerHost) {
          const debuggerHost = Constants.manifest2.extra.expoGo.debuggerHost;
          if (debuggerHost && typeof debuggerHost === 'string') {
            return debuggerHost.split(':')[0];
          }
        }
      }
    }
    
    // Final fallback
    return 'localhost';
  } catch (error) {
    console.warn('NetworkConfig: Error detecting network IP, using fallback:', error);
    return 'localhost';
  }
};

// --- Dynamically Get the Host URI (for mobile) ---
const getHostUri = (): string => {
  try {
    // Check if the expoConfig is available (modern Expo versions)
    if (Constants.expoConfig?.hostUri) {
      const hostUri = Constants.expoConfig.hostUri;
      if (hostUri && typeof hostUri === 'string') {
        return hostUri.split(':')[0];
      }
    }
    
    // Fallback for older Expo manifest formats
    if (Constants.manifest?.debuggerHost) {
      const debuggerHost = Constants.manifest.debuggerHost;
      if (debuggerHost && typeof debuggerHost === 'string') {
        return debuggerHost.split(':')[0];
      }
    }
    
    // Additional fallback for development builds
    if (__DEV__) {
      if (Constants.manifest2?.extra?.expoGo?.debuggerHost) {
        const debuggerHost = Constants.manifest2.extra.expoGo.debuggerHost;
        if (debuggerHost && typeof debuggerHost === 'string') {
          return debuggerHost.split(':')[0];
        }
      }
    }
    
    // Final fallback if no host is found
    return 'localhost';
  } catch (error) {
    console.warn('NetworkConfig: Error getting host URI, using fallback:', error);
    return 'localhost';
  }
};

// The dynamically determined IP address of your development machine
const LOCAL_IP = getHostUri();

// --- Network Configuration ---
export const getNetworkConfig = () => {
  try {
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
    
    // For mobile, use dynamic IP detection
    const mobileBackendUrl = `http://${LOCAL_IP}:3001`;
    return {
      backendUrl: mobileBackendUrl,
      socketUrl: mobileBackendUrl,
    };
  } catch (error) {
    console.warn('NetworkConfig: Error in getNetworkConfig, using fallback:', error);
    return {
      backendUrl: 'http://localhost:3001',
      socketUrl: 'http://localhost:3001',
    };
  }
};

// --- Convenience Functions ---
export const getBackendUrl = () => {
  try {
    return getNetworkConfig().backendUrl;
  } catch (error) {
    console.warn('NetworkConfig: Error getting backend URL, using fallback:', error);
    return 'http://localhost:3001';
  }
};

export const getSocketUrl = () => {
  try {
    return getNetworkConfig().socketUrl;
  } catch (error) {
    console.warn('NetworkConfig: Error getting socket URL, using fallback:', error);
    return 'http://localhost:3001';
  }
};

export const getApiUrl = (endpoint: string) => {
  try {
    const backendUrl = getBackendUrl();
    const apiUrl = `${backendUrl}/api${endpoint}`;
    console.log('NetworkConfig - Generated API URL:', apiUrl);
    return apiUrl;
  } catch (error) {
    console.warn('NetworkConfig: Error getting API URL, using fallback:', error);
    const fallbackUrl = `http://localhost:3001/api${endpoint}`;
    console.log('NetworkConfig - Using fallback URL:', fallbackUrl);
    return fallbackUrl;
  }
};

// --- Simple IP Detection for Web ---
export const getCurrentNetworkIP = (): Promise<string> => {
  return new Promise((resolve) => {
    try {
      if (isWeb && typeof window !== 'undefined' && window.location) {
        const hostname = window.location.hostname;
        resolve(hostname);
      } else {
        resolve('localhost');
      }
    } catch (error) {
      console.warn('NetworkConfig: Error in getCurrentNetworkIP, using fallback:', error);
      resolve('localhost');
    }
  });
};

// --- Web-specific direct access ---
export const getWebBackendUrl = (): string => {
  try {
    if (!isWeb) return 'http://localhost:3001';
    
    if (typeof window !== 'undefined' && window.location) {
      const hostname = window.location.hostname;
      if (hostname === 'localhost' || hostname === '127.0.0.1') {
        return 'http://localhost:3001';
      }
      return `http://${hostname}:3001`;
    }
    return 'http://localhost:3001';
  } catch (error) {
    console.warn('NetworkConfig: Error in getWebBackendUrl, using fallback:', error);
    return 'http://localhost:3001';
  }
};

export const getWebApiUrl = (endpoint: string): string => {
  try {
    const backendUrl = getWebBackendUrl();
    return `${backendUrl}/api${endpoint}`;
  } catch (error) {
    console.warn('NetworkConfig: Error in getWebApiUrl, using fallback:', error);
    return `http://localhost:3001/api${endpoint}`;
  }
};

// --- Manual IP Override (for when auto-detection fails) ---
let manualBackendIP: string | null = null;

export const setManualBackendIP = (ip: string) => {
  manualBackendIP = ip;
  console.log('NetworkConfig: Manual backend IP set to:', ip);
};

export const getManualBackendIP = (): string | null => {
  return manualBackendIP;
};

// --- Override-aware backend URL ---
export const getBackendUrlWithOverride = (): string => {
  try {
    if (manualBackendIP) {
      return `http://${manualBackendIP}:3001`;
    }
    return getBackendUrl();
  } catch (error) {
    console.warn('NetworkConfig: Error in getBackendUrlWithOverride, using fallback:', error);
    return 'http://localhost:3001';
  }
};

export const getApiUrlWithOverride = (endpoint: string): string => {
  try {
    const backendUrl = getBackendUrlWithOverride();
    return `${backendUrl}/api${endpoint}`;
  } catch (error) {
    console.warn('NetworkConfig: Error in getApiUrlWithOverride, using fallback:', error);
    return `http://localhost:3001/api${endpoint}`;
  }
};

// --- Debug Information ---
export const getDebugInfo = () => {
  const debugInfo = {
    platform: Platform.OS,
    isWeb,
    isMobile,
    expoConfig: Constants.expoConfig,
    manifest: Constants.manifest,
    manifest2: Constants.manifest2,
    localIP: LOCAL_IP,
    manualIP: manualBackendIP,
    networkConfig: getNetworkConfig(),
  };
  console.log('NetworkConfig - Debug info:', debugInfo);
  return debugInfo;
};

// --- Network Troubleshooting Helper ---
export const troubleshootNetwork = () => {
  const debugInfo = getDebugInfo();
  console.group('🔍 Network Configuration Debug Info');
  console.log('Platform:', debugInfo.platform);
  console.log('Is Web:', debugInfo.isWeb);
  console.log('Is Mobile:', debugInfo.isMobile);
  console.log('Expo Config:', debugInfo.expoConfig);
  console.log('Manifest:', debugInfo.manifest);
  console.log('Manifest2:', debugInfo.manifest2);
  console.log('Detected Local IP:', debugInfo.localIP);
  console.log('Manual IP Override:', debugInfo.manualIP);
  console.log('Network Config:', debugInfo.networkConfig);
  console.log('Backend URL:', getBackendUrl());
  console.log('Socket URL:', getSocketUrl());
  console.groupEnd();
  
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
