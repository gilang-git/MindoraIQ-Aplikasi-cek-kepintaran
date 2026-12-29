import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { QuizResult } from '../types/quiz';
import { requestPermissionWithExplanation } from './permissions';

const CHANNEL_ID = 'quiz-result';
let isChannelReady = false;

// Notifikasi tetap ditampilkan sebagai banner walaupun aplikasi sedang dibuka.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function requestQuizNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  // Android 13+ baru menampilkan popup izin setelah minimal satu channel dibuat.
  // Expo Go 58 di Android gagal membuat channel (expo/expo#53907); jika gagal,
  // notifikasi memakai channel bawaan expo-notifications.
  if (Platform.OS === 'android') {
    try {
      await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
        name: 'Hasil Tes',
        importance: AndroidImportance.HIGH,
      });
      isChannelReady = true;
    } catch (error) {
      console.warn('Gagal membuat channel notifikasi, memakai channel bawaan:', error);
    }
  }

  return requestPermissionWithExplanation({
    title: 'Izinkan Notifikasi',
    message: 'MindoraIQ akan mengirim notifikasi berisi skor setelah tes selesai. Izinkan notifikasi?',
    deniedMessage: 'Aktifkan izin notifikasi di pengaturan agar hasil tes bisa ditampilkan.',
    getPermission: Notifications.getPermissionsAsync,
    requestPermission: Notifications.requestPermissionsAsync,
  });
}

export async function notifyQuizFinished(result: QuizResult, showNotification: boolean): Promise<void> {
  if (Platform.OS === 'web') return;

  try {
    await Haptics.notificationAsync(
      result.percentage >= 60
        ? Haptics.NotificationFeedbackType.Success
        : Haptics.NotificationFeedbackType.Warning
    );
  } catch (error) {
    console.warn('Getaran tidak tersedia:', error);
  }

  if (!showNotification) return;

  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Tes Selesai!',
        body: `${result.category}: skor ${result.percentage}% (${result.correctAnswers}/${result.totalQuestions} benar).`,
        data: { screen: '/result', id: result.id },
      },
      trigger: isChannelReady ? { channelId: CHANNEL_ID } : null,
    });
  } catch (error) {
    console.warn('Gagal menampilkan notifikasi:', error);
  }
}
