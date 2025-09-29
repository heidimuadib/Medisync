const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Add resolver configuration for web compatibility
config.resolver.alias = {
  'react-native': 'react-native-web',
};

config.resolver.platforms = ['ios', 'android', 'web'];

module.exports = config;