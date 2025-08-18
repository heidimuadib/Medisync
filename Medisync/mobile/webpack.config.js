const createExpoWebpackConfigAsync = require('@expo/webpack-config');

module.exports = async function (env, argv) {
  const config = await createExpoWebpackConfigAsync(env, argv);
  
  // Customize the config before returning it.
  config.resolve.alias = {
    ...config.resolve.alias,
    'react-native$': 'react-native-web',
  };

  // Set the entry point for web
  if (env.platform === 'web') {
    config.entry = './index.web.js';
  }

  // Ensure proper web compatibility
  config.resolve.extensions = ['.web.js', '.web.tsx', '.web.ts', '.js', '.tsx', '.ts'];
  config.resolve.alias['react-native-gesture-handler'] = 'react-native-web';

  return config;
};
