import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import NotificationMenuItem from '../../components/NotificationMenuItem';
import NotificationPermissionCard, { NotificationFeedback } from '../../components/NotificationPermissionCard';
import PrimaryButton from '../../components/PrimaryButton';
import { colors } from '../../styles';
import { getNotificationPermissionGranted, getScheduledNotifications, requestNotificationPermission } from '../../lib/notificationService';
import { showMessage } from '../../utils/dialog';

export default function LocalNotificationsHub() {
  const router = useRouter();
  const [permissionGranted, setPermissionGranted] = useState<boolean | null>(null);
  const [scheduledCount, setScheduledCount] = useState(0);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const [granted, requests] = await Promise.all([
      getNotificationPermissionGranted(),
      getScheduledNotifications(),
    ]);
    setPermissionGranted(granted);
    setScheduledCount(requests.length);
  }, []);

  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

  const handleRequestPermission = async () => {
    setBusy(true);
    try {
      const granted = await requestNotificationPermission();
      if (!granted) throw new Error('Izin notifikasi belum diberikan. Aktifkan lewat Pengaturan.');
      setFeedback('Izin notifikasi aktif. Notifikasi lokal siap digunakan.');
      showMessage('Berhasil', 'Izin notifikasi aktif. Notifikasi lokal siap digunakan.');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal meminta izin notifikasi.';
      setFeedback(message);
      showMessage('Gagal', message);
    } finally {
      setBusy(false);
      await refresh();
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.hero}>
        <View style={styles.heroIcon}><Ionicons name="notifications-outline" size={22} color={colors.primary} /></View>
        <View style={styles.flex}>
          <Text style={styles.heroTitle}>Notifikasi Lokal</Text>
          <Text style={styles.heroDesc}>Kirim notifikasi instan, jadwalkan alarm, jalankan misi, dan kelola daftar terjadwal.</Text>
        </View>
      </View>

      <NotificationPermissionCard permissionGranted={permissionGranted} busy={busy} onRequest={handleRequestPermission} />
      <NotificationFeedback message={feedback} />

      <Text style={styles.label}>Menu Notifikasi</Text>
      <View style={styles.menuCard}>
        <NotificationMenuItem icon="flash-outline" title="Instan & Tertunda" desc="Kirim sekarang atau jadwalkan 5 detik lagi" onPress={() => router.push('/notifikasi/instan')} />
        <NotificationMenuItem icon="calendar-outline" title="Alarm Harian" desc="Pengingat berulang setiap hari pukul 12:00 dan 19:00" onPress={() => router.push('/notifikasi/alarm-harian')} />
        <NotificationMenuItem icon="flag-outline" title="Misi Belajar" desc="Mulai misi 30 menit, batalkan pengingat lebih awal" onPress={() => router.push('/notifikasi/misi')} />
        <NotificationMenuItem icon="list-outline" title="Daftar Terjadwal" desc="Lihat dan batalkan notifikasi yang sudah dijadwalkan" badge={scheduledCount > 0 ? String(scheduledCount) : undefined} onPress={() => router.push('/notifikasi/daftar')} last />
      </View>

      <PrimaryButton title="Notifikasi Push Jarak Jauh" icon="send-outline" variant="outline" onPress={() => router.push('/push')} style={styles.pushBtn} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 18, paddingBottom: 40 },
  flex: { flex: 1 },
  hero: { flexDirection: 'row', gap: 12, backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 16, marginBottom: 14 },
  heroIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.primarySoft, justifyContent: 'center', alignItems: 'center' },
  heroTitle: { fontSize: 17, fontWeight: '700', color: colors.textPrimary },
  heroDesc: { fontSize: 12, lineHeight: 17, color: colors.textSecondary, marginTop: 2 },
  label: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, letterSpacing: 0.5, textTransform: 'uppercase', marginBottom: 8 },
  menuCard: { backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.border, overflow: 'hidden', marginBottom: 14 },
  pushBtn: { marginTop: 2 },
});
