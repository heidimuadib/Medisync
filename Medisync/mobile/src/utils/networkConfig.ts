// Network configuration - automatically detect the current host
export const getNetworkConfig = () => {
  if (typeof (globalThis as any).window === 'undefined') {
    return {
      backendUrl: 'http://localhost:3001',
      socketUrl: 'http://localhost:3001',
      isExternalAccess: false,
      currentUrl: 'http://localhost:8081',
    };
  }
  
  const window = (globalThis as any).window;
  const hostname = window.location.hostname;
  const port = window.location.port;
  
  // If accessing from external IP, use that IP for backend
  if (hostname !== 'localhost' && hostname !== '127.0.0.1') {
    return {
      backendUrl: `http://${hostname}:3001`,
      socketUrl: `http://${hostname}:3001`,
      isExternalAccess: true,
      currentUrl: `${window.location.protocol}//${hostname}:${port}`,
    };
  }
  
  // Local development
  return {
    backendUrl: 'http://localhost:3001',
    socketUrl: 'http://localhost:3001',
    isExternalAccess: false,
    currentUrl: `${window.location.protocol}//${hostname}:${port}`,
  };
};

// Convenience functions
export const getBackendUrl = () => getNetworkConfig().backendUrl;
export const getSocketUrl = () => getNetworkConfig().socketUrl;
export const getApiUrl = (endpoint: string) => `${getBackendUrl()}/api${endpoint}`;
