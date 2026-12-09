import { Linking } from 'react-native';
import { askConfirm, confirmAction } from './dialog';

interface PermissionState {
  granted: boolean;
  canAskAgain: boolean;
}

interface PermissionRequest {
  title: string;
  message: string;
  deniedMessage: string;
  getPermission: () => Promise<PermissionState>;
  requestPermission: () => Promise<PermissionState>;
}

// Dialog penjelasan dari aplikasi selalu ditampilkan lebih dulu, baru kemudian popup izin sistem.
export async function requestPermissionWithExplanation({
  title,
  message,
  deniedMessage,
  getPermission,
  requestPermission,
}: PermissionRequest): Promise<boolean> {
  const isAccepted = await askConfirm(title, message, 'Izinkan', 'Jangan Sekarang');
  if (!isAccepted) return false;

  const current = await getPermission();
  if (current.granted) return true;

  const requested = current.canAskAgain ? await requestPermission() : current;
  if (!requested.granted) {
    confirmAction({
      title: 'Izin ditolak',
      message: deniedMessage,
      confirmText: 'Buka Pengaturan',
      cancelText: 'Nanti',
      onConfirm: () => Linking.openSettings(),
    });
  }
  return requested.granted;
}
