import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// Ensures notifications shown while the app is foregrounded still
// display a banner/alert, rather than being silently suppressed.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

let androidChannelReady = false;

async function ensureAndroidChannel() {
  if (Platform.OS !== 'android' || androidChannelReady) return;
  await Notifications.setNotificationChannelAsync('emergency-alerts', {
    name: 'Emergency Alerts',
    importance: Notifications.AndroidImportance.HIGH,
  });
  androidChannelReady = true;
}

// Requests permission if not already granted. Returns true/false.
export async function ensureNotificationPermission() {
  const existing = await Notifications.getPermissionsAsync();
  if (existing.status === 'granted') return true;
  const requested = await Notifications.requestPermissionsAsync();
  return requested.status === 'granted';
}

// Fires a local push notification simulating the given alert.
// This is a simulated alert (hardcoded demo data), consistent with
// the project brief's "simulated emergency" requirement.
export async function sendSimulatedAlert(alert) {
  const granted = await ensureNotificationPermission();
  if (!granted) {
    throw new Error('Notification permission not granted');
  }
  await ensureAndroidChannel();

  await Notifications.scheduleNotificationAsync({
    content: {
      title: `⚠️ ${alert.severity} Alert: ${alert.area}`,
      body: alert.description,
      sound: true,
    },
    trigger: null, // null = fire immediately
  });
}