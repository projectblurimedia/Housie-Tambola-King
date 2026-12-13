import { Platform } from 'react-native';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { supabase } from '@/lib/supabase';

/**
 * Registers this phone for push (owner, 2026-12-12: host "Notify" reminders). Android uses the
 * Firebase (FCM) device token directly — the notify-player Edge Function sends through FCM.
 * Builds before 1.2.0 have no Firebase config, so getting a token fails there: silent no-op.
 */
let lastToken: string | null = null;
let listening = false;

async function save(token: string) {
  if (!token || token === lastToken) return;
  lastToken = token;
  await supabase.rpc('register_push_token', { p_token: token, p_platform: Platform.OS === 'ios' ? 'ios' : 'android' });
}

export async function registerForPush(): Promise<void> {
  if (!Device.isDevice || Platform.OS === 'web') return;
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('games', {
        name: 'Games',
        importance: Notifications.AndroidImportance.HIGH,
        sound: 'default',
        vibrationPattern: [0, 250, 150, 250],
      });
    }
    const permission = await Notifications.requestPermissionsAsync();
    if (!permission.granted) return;
    const { data } = await Notifications.getDevicePushTokenAsync();
    await save(String(data));
    if (!listening) {
      listening = true;
      // FCM rotates tokens now and then; keep the server's copy current.
      Notifications.addPushTokenListener((t) => save(String(t.data)).catch(() => undefined));
    }
  } catch {
    // No Firebase in this build / permission refused: nothing depends on push.
  }
}

/** Where a tapped notification points: a room id, or 'friends' for friend requests / invites. */
export const FRIENDS_TARGET = 'friends';

export function roomFromNotification(resp: Notifications.NotificationResponse | null | undefined): string | null {
  const d = resp?.notification.request.content.data as Record<string, unknown> | undefined;
  if (d && d.type === 'friends') return FRIENDS_TARGET;
  return d && d.type === 'room' && typeof d.roomId === 'string' ? d.roomId : null;
}
