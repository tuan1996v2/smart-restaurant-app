/**
 * @format
 */

import { IS_DEV } from './src/env';
import { markJsStart } from './src/utils/perfMonitor';

if (__DEV__ || IS_DEV) {
  markJsStart();
}

import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';
import { registerFCMBackgroundHandler } from './src/firebase/fcmService';

if (__DEV__ || IS_DEV) {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('./ReactotronConfig');
}

registerFCMBackgroundHandler();

AppRegistry.registerComponent(appName, () => App);
