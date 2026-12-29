import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import NotificationPermissionCard, { NotificationFeedback } from '../../../components/NotificationPermissionCard';
import PrimaryButton from '../../../components/PrimaryButton';
import { colors, globalStyles } from '../../../styles';
import { scheduleDailyStudyReminder, scheduleFiveSecondNotification, requestNotificationPermission } from '../../../lib/notificationService';
import { useNotificationActions, useNotificationPermission } from '../../../hooks/useNotificationActions';

export default function DailyAlarmScreen() {
  const { permissionGranted, refreshPermission } = useNotificationPermission();
  const { busyAction, isBusy, feedback, ensurePermission, runAction } = useNotificationActions();

  const handlePermission = () => runAction('permission', async () => {
    const granted = await requestNotificationPermission();
    if (!granted) throw new Error('Izin notifikasi belum diberikan. Aktifkan lewat Pengaturan.');
    return 'Izin notifikasi aktif. Notifikasi lokal siap digunakan.';
  }, refreshPermission);

  const handleLunch = () => runAction('daily-lunch', async () => {
    await ensurePermission();
    const id = await scheduleFiveSecondNotification(12, 0);
    return `Alarm makan siang 12:00 dijadwalkan dan berulang setiap hari. ID: ${id}`;
  });

  const handleStudy = (hour: 19 | 21) => runAction('daily-study', async () => {
    await ensurePermission();
    const id = await scheduleDailyStudyReminder(hour, 0);
    return `Pengingat belajar harian ${hour}:00 dijadwalkan. ID: ${id}`;
  });

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <NotificationPermissionCard permissionGranted={permissionGranted} busy={busyAction === 'permission'} onRequest={handlePermission} />
      <NotificationFeedback message={feedback} />
      <Text style={styles.label}>Alarm Berulang</Text>
      <View style={styles.card}>
        <View style={styles.head}>
          <Ionicons name="calendar-outline" size={18} color={colors.primary} />
          <Text style={styles.headTitle}>Setiap Hari</Text>
        </View>
        <Text style={styles.desc}>Pilih alarm makan siang pukul 12.00 atau pengingat belajar pukul 19.00 dan 21.00.</Text>
        <PrimaryButton title="Alarm Makan Siang 12:00" icon="restaurant-outline" onPress={handleLunch} disabled={isBusy} style={styles.btn} />
        {([19, 21] as const).map(hour => (
          <PrimaryButton
            key={hour}
            title={`Pengingat Belajar ${hour}:00`}
            icon="book-outline"
            variant="outline"
            onPress={() => handleStudy(hour)}
            disabled={isBusy}
            style={styles.btn}
          />
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: globalStyles.page,
  label: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, letterSpacing: 0.5, textTransform: 'uppercase', marginBottom: 8 },
  card: { backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 16 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headTitle: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
  desc: { fontSize: 12, lineHeight: 17, color: colors.textSecondary, marginTop: 6 },
  btn: { marginTop: 12 },
});
