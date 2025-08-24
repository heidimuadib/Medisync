import Constants from 'expo-constants';

// --- Dynamically Get the Host URI ---
// This function extracts the IP address from the Expo Go manifest.
// It's the recommended way to get your development machine's IP.
const getHostUri = (): string => {
  // Check if the manifest2 is available (modern Expo versions)
  if (Constants.expoConfig?.hostUri) {
    return Constants.expoConfig.hostUri.split(':')[0];
  }
  // Fallback for older Expo manifest formats
  if (Constants.manifest?.debuggerHost) {
    return Constants.manifest.debuggerHost.split(':')[0];
  }
  // Final fallback if no host is found (e.g., in production)
  return 'localhost';
};

// The dynamically determined IP address of your development machine
const LOCAL_IP = getHostUri();

// --- Network Configuration ---
export const getNetworkConfig = () => {
  return {
    backendUrl: `http://${LOCAL_IP}:3001`,
    socketUrl: `http://${LOCAL_IP}:3001`,
  };
};

// --- Convenience Functions ---
export const getBackendUrl = () => getNetworkConfig().backendUrl;
export const getSocketUrl = () => getNetworkConfig().socketUrl;
export const getApiUrl = (endpoint: string) => `${getBackendUrl()}/api${endpoint}`;
