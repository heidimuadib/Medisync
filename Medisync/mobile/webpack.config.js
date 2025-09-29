const createExpoWebpackConfigAsync = require('@expo/webpack-config');

module.exports = async function (env, argv) {
  const config = await createExpoWebpackConfigAsync(env, argv, { 
    ...env,
    projectRoot: __dirname
  });
  
  // Set the entry point for web
  if (env.platform === 'web') {
    config.entry = './index.web.js';
  }

  // Ensure proper web compatibility
  config.resolve.extensions = ['.web.js', '.web.tsx', '.web.ts', '.js', '.tsx', '.ts'];

  // Alias configuration for web
  config.resolve.alias = {
    'react-native$': 'react-native-web',
    'react-native-gesture-handler': 'react-native-web',
    'react-native-reanimated': 'react-native-web',
    'react-native-screens': 'react-native-web',
    'react-native-safe-area-context': 'react-native-web',
    'react-native-vector-icons': 'react-native-web',
    'react-native-calendars': 'react-native-web',
    'react-native-paper': 'react-native-web',
    '@react-native-async-storage/async-storage': 'react-native-web',
    'expo-secure-store': 'react-native-web',
    'expo-camera': 'react-native-web',
    'expo-image-picker': 'react-native-web',
    'expo-document-picker': 'react-native-web',
    'expo-file-system': 'react-native-web',
    'expo-notifications': 'react-native-web',
  };

  return config;
};