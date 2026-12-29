import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import NotificationPermissionCard, { NotificationFeedback } from '../../../components/NotificationPermissionCard';
import PrimaryButton from '../../../components/PrimaryButton';
import { colors } from '../../../styles';
import { completeMissionAndCancelAlert, getActiveReminderId, startMissionWithReminder, requestNotificationPermission } from '../../../lib/notificationService';
import { useNotificationActions, useNotificationPermission } from '../../../hooks/useNotificationActions';

export default function MissionReminderScreen() {
  const { permissionGranted, refreshPermission } = useNotificationPermission();
  const { busyAction, isBusy, feedback, ensurePermission, runAction } = useNotificationActions();
  const [activeMissionId, setActiveMissionId] = useState<string | null>(null);

  const refreshMission = useCallback(async () => {
    setActiveMissionId(await getActiveReminderId());
  }, []);

  useFocusEffect(useCallback(() => { refreshMission(); }, [refreshMission]));

  const handlePermission = () => runAction('permission', async () => {
    const granted = await requestNotificationPermission();
    if (!granted) throw new Error('Izin notifikasi belum diberikan. Aktifkan lewat Pengaturan.');
    return 'Izin notifikasi aktif. Notifikasi lokal siap digunakan.';
  }, refreshPermission);

  const handleStart = (seconds: number) => runAction(`mission-${seconds}`, async () => {
    await ensurePermission();
    const id = await startMissionWithReminder(seconds);
    const label = seconds >= 60 ? `${Math.round(seconds / 60)} menit` : `${seconds} detik`;
    return `Pengingat misi ${label} dijadwalkan. ID tersimpan: ${id}`;
  }, refreshMission);

  const handleComplete = () => runAction('complete-mission', async () => {
    const cancelledId = await completeMissionAndCancelAlert();
    if (!cancelledId) throw new Error('Tidak ada pengingat misi aktif yang bisa dibatalkan.');
    return `Misi selesai. Pengingat ${cancelledId} dibatalkan lebih awal.`;
  }, refreshMission);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <NotificationPermissionCard permissionGranted={permissionGranted} busy={busyAction === 'permission'} onRequest={handlePermission} />
      <NotificationFeedback message={feedback} />
      <Text style={styles.label}>Misi Belajar</Text>
      <View style={styles.card}>
        <View style={styles.head}>
          <View style={styles.iconWrap}><Ionicons name="flag-outline" size={18} color={colors.accent} /></View>
          <View style={styles.flex}>
            <Text style={styles.headTitle}>Misi Belajar 30 Menit</Text>
            <Text style={styles.desc}>Jadwalkan pengingat, lalu selesaikan untuk membatalkannya sebelum berbunyi.</Text>
          </View>
        </View>
        <View style={styles.idBox}>
          <Text style={styles.idLabel}>Pengingat misi aktif</Text>
          <Text style={styles.idValue}>{activeMissionId ?? 'Belum ada pengingat aktif'}</Text>
        </View>
        <PrimaryButton title="Mulai Misi 30 Menit" icon="time-outline" onPress={() => handleStart(1800)} disabled={isBusy} style={styles.btn} />
        <PrimaryButton title="Uji Cepat 10 Detik" icon="timer-outline" variant="outline" onPress={() => handleStart(10)} disabled={isBusy} style={styles.btn} />
        <PrimaryButton title="Selesaikan & Batalkan Pengingat" icon="checkmark-done-outline" variant="secondary" onPress={handleComplete} disabled={isBusy || !activeMissionId} style={styles.btn} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 18, paddingBottom: 40 },
  flex: { flex: 1 },
  label: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, letterSpacing: 0.5, textTransform: 'uppercase', marginBottom: 8 },
  card: { backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 16 },
  head: { flexDirection: 'row', gap: 10 },
  iconWrap: { width: 36, height: 36, borderRadius: 8, backgroundColor: colors.accentSoft, justifyContent: 'center', alignItems: 'center' },
  headTitle: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
  desc: { fontSize: 11, lineHeight: 16, color: colors.textSecondary, marginTop: 1 },
  idBox: { backgroundColor: colors.surfaceAlt, borderRadius: 8, borderWidth: 1, borderColor: colors.border, padding: 10, marginTop: 12 },
  idLabel: { fontSize: 10, fontWeight: '700', color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.4 },
  idValue: { fontSize: 12, color: colors.textPrimary, marginTop: 2 },
  btn: { marginTop: 12 },
});
