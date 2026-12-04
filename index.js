import 'react-native-gesture-handler';
import { AppRegistry } from 'react-native';
import { getMessaging, setBackgroundMessageHandler } from '@react-native-firebase/messaging';
import App from './src/App';
import { name as appName } from './app.json';

const messagingInstance = getMessaging();

setBackgroundMessageHandler(messagingInstance, async () => {
  // Handler must stay registered so background messages are delivered.
});

AppRegistry.registerComponent(appName, () => App);