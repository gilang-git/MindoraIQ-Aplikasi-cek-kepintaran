import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { AndroidImportance, IosAuthorizationStatus } from 'expo-notifications';
import { router } from 'expo-router';
import { Platform } from 'react-native';
import { requestPermissionWithExplanation } from '../utils/permissions';
import { resolveMissionRoute, type NotificationPayload } from '../utils/notificationRouting';

export { resolveMissionRoute };

// ID channel Android dipakai bersama oleh notifikasi lokal dan push.
// Nama "default" sengaja dipilih agar konsisten dengan materi Modul 6.
export const NOTIFICATION_CHANNEL_ID = 'default';

// Kunci penyimpanan lokal untuk ID pengingat misi aktif dan token push terakhir.
export const ACTIVE_MISSION_KEY = '@mindoraiq_active_mission_reminder_v1';
export const PUSH_TOKEN_KEY = '@mindoraiq_expo_push_token_v1';

let isChannelReady = false;
let hasAttemptedChannel = false;
let activeReminderId: string | null = null;

// 2.1 Penanganan notifikasi saat aplikasi sedang di latar depan.
// Tanpa handler ini, iOS/Android membisukan banner ketika aplikasi terbuka.
if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

type SchedulableTrigger =
  | Notifications.DailyTriggerInput
  | Notifications.TimeIntervalTriggerInput;

function withChannel(trigger: SchedulableTrigger): SchedulableTrigger {
  if (Platform.OS === 'android' && isChannelReady) {
    return { ...trigger, channelId: NOTIFICATION_CHANNEL_ID };
  }
  return trigger;
}

function immediateTrigger(): Notifications.NotificationTriggerInput {
  if (Platform.OS === 'android' && isChannelReady) {
    return { channelId: NOTIFICATION_CHANNEL_ID };
  }
  return null;
}

function assertNotificationsSupported(): void {
  if (Platform.OS === 'web') {
    throw new Error('Notifikasi tidak didukung di browser. Jalankan di Expo Go atau perangkat fisik.');
  }
}

// 3.2 Saluran Pemberitahuan Android (wajib Android 8.0+).
// Dibungkus try/catch karena Expo Go SDK 58 di Android bisa gagal membuat channel.
export async function ensureAndroidChannel(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  if (hasAttemptedChannel) return isChannelReady;

  hasAttemptedChannel = true;
  try {
    await Notifications.setNotificationChannelAsync(NOTIFICATION_CHANNEL_ID, {
      name: 'MindoraIQ Notifications',
      importance: AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#2563EB',
      sound: 'default',
    });
    isChannelReady = true;
  } catch (error) {
    // Jika channel gagal dibuat, Expo tetap memakai channel bawaan (Miscellaneous).
    console.warn('Gagal membuat channel Android, memakai channel bawaan:', error);
    isChannelReady = false;
  }

  return isChannelReady;
}

// 3.2 Validasi perangkat fisik + konfigurasi channel Android.
export async function setupDeviceAndChannel(): Promise<boolean> {
  if (!Device.isDevice) {
    return false;
  }

  await ensureAndroidChannel();
  return true;
}

export async function getNotificationPermissionGranted(): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  try {
    const permissions = await Notifications.getPermissionsAsync();
    return (
      permissions.granted ||
      permissions.ios?.status === IosAuthorizationStatus.PROVISIONAL
    );
  } catch (error) {
    console.warn('Gagal membaca status izin notifikasi:', error);
    return false;
  }
}

// 3.3 Meminta izin notifikasi dengan dialog penjelasan dari aplikasi.
export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  // Android 13+ baru menampilkan popup izin setelah minimal satu channel ada.
  await ensureAndroidChannel();

  return requestPermissionWithExplanation({
    title: 'Izinkan Notifikasi',
    message:
      'MindoraIQ akan mengirim pengingat belajar, hasil tes, dan notifikasi push. Izinkan notifikasi?',
    deniedMessage:
      'Aktifkan izin notifikasi di pengaturan agar pengingat dan notifikasi dapat tampil.',
    getPermission: Notifications.getPermissionsAsync,
    requestPermission: Notifications.requestPermissionsAsync,
  });
}

// 3.3 Mendapatkan ExponentPushToken unik perangkat.
export async function fetchDevicePushToken(): Promise<string | null> {
  if (Platform.OS === 'web') return null;

  try {
    const projectId =
      Constants?.expoConfig?.extra?.eas?.projectId ??
      Constants?.easConfig?.projectId;

    const pushTokenData = await Notifications.getExpoPushTokenAsync(
      projectId ? { projectId } : undefined
    );
    const token = pushTokenData.data;

    console.log('Your Device Push Token:', token);
    await AsyncStorage.setItem(PUSH_TOKEN_KEY, token);
    return token;
  } catch (error) {
    console.error('Failed to obtain push token:', error);
    return null;
  }
}

// Alur lengkap pendaftaran push: perangkat fisik -> channel -> izin -> token.
export async function registerForPushNotificationsAsync(): Promise<string | null> {
  if (Platform.OS === 'web') return null;

  if (!(await setupDeviceAndChannel())) {
    return null;
  }

  const isGranted = await requestNotificationPermission();
  if (!isGranted) {
    return null;
  }

  return fetchDevicePushToken();
}

export async function getCachedPushToken(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(PUSH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function getExpoProjectId(): string | null {
  return (
    Constants?.expoConfig?.extra?.eas?.projectId ??
    Constants?.easConfig?.projectId ??
    null
  );
}

// 2.2 Pemicu notifikasi instan.
export async function scheduleInstantNotification(): Promise<string> {
  assertNotificationsSupported();
  await ensureAndroidChannel();

  return Notifications.scheduleNotificationAsync({
    content: {
      title: 'MindoraIQ • Notifikasi Instan',
      body: 'Notifikasi lokal langsung tampil, bahkan tanpa koneksi internet.',
      sound: true,
      data: { screen: '/notifikasi/instan', type: 'instant' },
    },
    trigger: immediateTrigger(),
  });
}

// 2.2 Pemicu notifikasi tertunda (default 5 detik).
export async function scheduleDelayedNotification(seconds = 5): Promise<string> {
  assertNotificationsSupported();
  await ensureAndroidChannel();

  const trigger: Notifications.TimeIntervalTriggerInput = {
    type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
    seconds: Math.max(1, Math.round(seconds)),
    repeats: false,
  };

  return Notifications.scheduleNotificationAsync({
    content: {
      title: 'Pengingat Tertunda MindoraIQ',
      body: `Notifikasi ini dijadwalkan ${seconds} detik dari sekarang.`,
      sound: true,
      data: { screen: '/notifikasi/instan', type: 'delayed', seconds },
    },
    trigger: withChannel(trigger),
  });
}

// Alarm harian berulang pada jam tertentu.
// Catatan SDK 58: DailyTriggerInput sudah otomatis berulang setiap hari,
// sehingga properti `repeats` tidak diperlukan (dan tidak ada di tipenya).
export async function scheduleFiveSecondNotification(
  hour = 12,
  minute = 0
): Promise<string> {
  assertNotificationsSupported();
  await ensureAndroidChannel();

  const trigger: Notifications.DailyTriggerInput = {
    type: Notifications.SchedulableTriggerInputTypes.DAILY,
    hour,
    minute,
  };

  return Notifications.scheduleNotificationAsync({
    content: {
      title: 'Lunchtime Operative! 🍲',
      body: 'Your favorite Level 5 Seblak spot is open. Order now before it sells out!',
      sound: true,
      data: { promoCode: 'EATGOOD99', screen: '/notifikasi/alarm-harian', type: 'daily-lunch' },
    },
    trigger: withChannel(trigger),
  });
}

export async function scheduleDailyStudyReminder(
  hour = 19,
  minute = 0
): Promise<string> {
  assertNotificationsSupported();
  await ensureAndroidChannel();

  const trigger: Notifications.DailyTriggerInput = {
    type: Notifications.SchedulableTriggerInputTypes.DAILY,
    hour,
    minute,
  };

  return Notifications.scheduleNotificationAsync({
    content: {
      title: 'Waktunya Latihan Kognitif Harian 🧠',
      body: 'Luangkan 10 menit untuk menjaga ketajaman logika Anda di MindoraIQ.',
      sound: true,
      data: { screen: '/notifikasi/alarm-harian', type: 'daily-study' },
    },
    trigger: withChannel(trigger),
  });
}

// Menyimpan notificationId agar bisa dibatalkan secara spesifik.
export async function getActiveReminderId(): Promise<string | null> {
  if (activeReminderId) return activeReminderId;

  try {
    activeReminderId = await AsyncStorage.getItem(ACTIVE_MISSION_KEY);
  } catch {
    activeReminderId = null;
  }
  return activeReminderId;
}

export async function startMissionWithReminder(seconds = 1800): Promise<string> {
  assertNotificationsSupported();
  await ensureAndroidChannel();

  // Misi sebelumnya dibatalkan dulu agar tidak menumpuk di antrean.
  const previousId = await getActiveReminderId();
  if (previousId) {
    try {
      await Notifications.cancelScheduledNotificationAsync(previousId);
    } catch (error) {
      console.warn('Gagal membatalkan pengingat misi sebelumnya:', error);
    }
  }

  const trigger: Notifications.TimeIntervalTriggerInput = {
    type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
    seconds: Math.max(1, Math.round(seconds)),
    repeats: false,
  };

  const notificationId = await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Tactical HQ Alert',
      body: 'Operative! Segera selesaikan misi belajarmu sebelum waktu habis!',
      sound: true,
      data: { screen: '/notifikasi/misi', type: 'mission' },
    },
    trigger: withChannel(trigger),
  });

  activeReminderId = notificationId;
  await AsyncStorage.setItem(ACTIVE_MISSION_KEY, notificationId);
  console.log('Reminder scheduled with ID:', notificationId);
  return notificationId;
}

export async function completeMissionAndCancelAlert(): Promise<string | null> {
  assertNotificationsSupported();

  const notificationId = await getActiveReminderId();
  if (!notificationId) {
    console.log('No active reminder to cancel.');
    return null;
  }

  // Hanya batalkan notifikasi dengan ID ini, bukan seluruh antrean.
  await Notifications.cancelScheduledNotificationAsync(notificationId);

  activeReminderId = null;
  await AsyncStorage.removeItem(ACTIVE_MISSION_KEY);
  console.log('Mission accomplished! Canceled reminder ID:', notificationId);
  return notificationId;
}

export async function cancelSpecificReminder(notificationId: string): Promise<void> {
  assertNotificationsSupported();
  await Notifications.cancelScheduledNotificationAsync(notificationId);

  if (activeReminderId === notificationId) {
    activeReminderId = null;
    await AsyncStorage.removeItem(ACTIVE_MISSION_KEY);
  }
}

export async function clearAllReminders(): Promise<void> {
  assertNotificationsSupported();
  await Notifications.cancelAllScheduledNotificationsAsync();
  await Notifications.dismissAllNotificationsAsync();
  activeReminderId = null;
  await AsyncStorage.removeItem(ACTIVE_MISSION_KEY);
}

export async function getScheduledNotifications(): Promise<Notifications.NotificationRequest[]> {
  if (Platform.OS === 'web') return [];
  try {
    return await Notifications.getAllScheduledNotificationsAsync();
  } catch (error) {
    console.warn('Gagal membaca daftar notifikasi terjadwal:', error);
    return [];
  }
}

// Perutean payload notifikasi ke layar yang sesuai.
export function routeToMissionScreen(payload: NotificationPayload): string {
  const target = resolveMissionRoute(payload);
  console.log('Routing notification payload to:', target);

  router.push(target as Parameters<typeof router.push>[0]);
  return target;
}
