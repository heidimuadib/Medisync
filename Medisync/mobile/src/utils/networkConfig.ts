// Network configuration for mobile app
// For mobile development, use your computer's IP address instead of localhost

// Replace this with your computer's actual IP address on your local network
const LOCAL_IP = '10.225.26.86'; // Your actual IP address

export const getNetworkConfig = () => {
  // For mobile development, always use the local IP address
  return {
    backendUrl: `http://${LOCAL_IP}:3001`,
    socketUrl: `http://${LOCAL_IP}:3001`,
    isExternalAccess: true,
    currentUrl: `http://${LOCAL_IP}:8081`,
  };
};

// Convenience functions
export const getBackendUrl = () => getNetworkConfig().backendUrl;
export const getSocketUrl = () => getNetworkConfig().socketUrl;
export const getApiUrl = (endpoint: string) => `${getBackendUrl()}/api${endpoint}`;
