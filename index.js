import 'react-native-gesture-handler';
import { AppRegistry } from 'react-native';
import { getMessaging, setBackgroundMessageHandler } from '@react-native-firebase/messaging';
import notifee from '@notifee/react-native';
import App from './src/App';
import { handleNotifeeEvent } from './src/services/stats/weeklyReport';
import { name as appName } from './app.json';

const messagingInstance = getMessaging();

setBackgroundMessageHandler(messagingInstance, async () => {
  // Handler must stay registered so background messages are delivered.
});

// Weekly report notification tapped while the app is in the background (Android) -> Stats
notifee.onBackgroundEvent(handleNotifeeEvent);

AppRegistry.registerComponent(appName, () => App);