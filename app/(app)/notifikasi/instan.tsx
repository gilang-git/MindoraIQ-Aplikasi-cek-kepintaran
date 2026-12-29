import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import NotificationPermissionCard, { NotificationFeedback } from '../../../components/NotificationPermissionCard';
import PrimaryButton from '../../../components/PrimaryButton';
import { colors } from '../../../styles';
import { requestNotificationPermission, scheduleDelayedNotification, scheduleInstantNotification } from '../../../lib/notificationService';
import { useNotificationActions, useNotificationPermission } from '../../../hooks/useNotificationActions';

export default function InstantNotificationsScreen() {
  const { permissionGranted, refreshPermission } = useNotificationPermission();
  const { busyAction, isBusy, feedback, ensurePermission, runAction } = useNotificationActions();

  const handleInstant = () => runAction('instant', async () => {
    await ensurePermission();
    const id = await scheduleInstantNotification();
    return `Notifikasi instan dikirim. ID: ${id}`;
  });

  const handleDelayed = () => runAction('delayed', async () => {
    await ensurePermission();
    const id = await scheduleDelayedNotification(5);
    return `Notifikasi dijadwalkan 5 detik lagi. ID: ${id}`;
  });

  const handlePermission = () => runAction('permission', async () => {
    const granted = await requestNotificationPermission();
    if (!granted) throw new Error('Izin notifikasi belum diberikan. Aktifkan lewat Pengaturan.');
    return 'Izin notifikasi aktif. Notifikasi lokal siap digunakan.';
  }, refreshPermission);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <NotificationPermissionCard permissionGranted={permissionGranted} busy={busyAction === 'permission'} onRequest={handlePermission} />
      <NotificationFeedback message={feedback} />
      <Text style={styles.label}>Kirim Notifikasi</Text>
      <View style={styles.card}>
        <View style={styles.head}>
          <Ionicons name="flash-outline" size={18} color={colors.primary} />
          <Text style={styles.headTitle}>Langsung & 5 Detik</Text>
        </View>
        <Text style={styles.desc}>Notifikasi instan tampil sekarang juga. Notifikasi tertunda muncul 5 detik setelah dijadwalkan.</Text>
        <PrimaryButton title="Kirim Notifikasi Instan" icon="flash-outline" onPress={handleInstant} disabled={isBusy} style={styles.btn} />
        <PrimaryButton title="Jadwalkan 5 Detik Lagi" icon="timer-outline" variant="outline" onPress={handleDelayed} disabled={isBusy} style={styles.btn} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 18, paddingBottom: 40 },
  label: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, letterSpacing: 0.5, textTransform: 'uppercase', marginBottom: 8 },
  card: { backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 16 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headTitle: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
  desc: { fontSize: 12, lineHeight: 17, color: colors.textSecondary, marginTop: 6 },
  btn: { marginTop: 12 },
});
