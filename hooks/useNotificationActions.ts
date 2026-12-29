import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import {
  getNotificationPermissionGranted,
  requestNotificationPermission,
} from '../lib/notificationService';
import { showMessage } from '../utils/dialog';

export function useNotificationPermission() {
  const [permissionGranted, setPermissionGranted] = useState<boolean | null>(null);
  const refresh = useCallback(async () => {
    setPermissionGranted(await getNotificationPermissionGranted());
  }, []);
  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));
  return { permissionGranted, setPermissionGranted, refreshPermission: refresh };
}

export function useNotificationActions() {
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const ensurePermission = useCallback(async () => {
    if (await getNotificationPermissionGranted()) return;
    const granted = await requestNotificationPermission();
    if (!granted) throw new Error('Izin notifikasi diperlukan agar notifikasi dapat tampil.');
  }, []);

  const runAction = useCallback(async (
    actionKey: string,
    action: () => Promise<string | null | void>,
    onDone?: () => void | Promise<void>,
  ) => {
    setBusyAction(actionKey);
    try {
      const message = await action();
      if (message) { setFeedback(message); showMessage('Berhasil', message); }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Terjadi kesalahan saat memproses notifikasi.';
      setFeedback(message); showMessage('Gagal', message);
    } finally {
      setBusyAction(null);
      await onDone?.();
    }
  }, []);

  return { busyAction, isBusy: busyAction !== null, feedback, setFeedback, ensurePermission, runAction };
}
