import { Platform } from 'react-native';

let LinearGradient: any;

if (Platform.OS === 'web') {
  LinearGradient = require('react-native-web-linear-gradient').default;
} else {
  LinearGradient = require('react-native-linear-gradient').default;
}

export default LinearGradient;
