import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';
import NotificationPermissionCard, { NotificationFeedback } from '../../../components/NotificationPermissionCard';
import { colors } from '../../../styles';
import { cancelSpecificReminder, clearAllReminders, getScheduledNotifications, requestNotificationPermission } from '../../../lib/notificationService';
import { confirmAction } from '../../../utils/dialog';
import { useNotificationActions, useNotificationPermission } from '../../../hooks/useNotificationActions';

function describeTrigger(request: Notifications.NotificationRequest): string {
  const trigger = request.trigger as unknown as Record<string, unknown> | null;
  if (!trigger) return 'Langsung';
  if (trigger.type === Notifications.SchedulableTriggerInputTypes.DAILY) {
    const hour = typeof trigger.hour === 'number' ? trigger.hour : 0;
    const minute = typeof trigger.minute === 'number' ? trigger.minute : 0;
    return `Harian ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  }
  if (trigger.type === Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL) {
    const seconds = typeof trigger.seconds === 'number' ? trigger.seconds : 0;
    const repeats = trigger.repeats === true;
    const label = seconds >= 60 ? `${Math.round(seconds / 60)} menit` : `${seconds} detik`;
    return `${label}${repeats ? ' (berulang)' : ''}`;
  }
  return typeof trigger.type === 'string' ? trigger.type : 'Terjadwal';
}

export default function ScheduledListScreen() {
  const { permissionGranted, refreshPermission } = useNotificationPermission();
  const { busyAction, isBusy, feedback, runAction } = useNotificationActions();
  const [scheduled, setScheduled] = useState<Notifications.NotificationRequest[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(true);

  const refresh = useCallback(async () => {
    try { setScheduled(await getScheduledNotifications()); }
    finally { setIsRefreshing(false); }
  }, []);

  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

  const handlePermission = () => runAction('permission', async () => {
    const granted = await requestNotificationPermission();
    if (!granted) throw new Error('Izin notifikasi belum diberikan. Aktifkan lewat Pengaturan.');
    return 'Izin notifikasi aktif. Notifikasi lokal siap digunakan.';
  }, refreshPermission);

  const handleCancelSpecific = (id: string) => runAction(`cancel-${id}`, async () => {
    await cancelSpecificReminder(id);
    return 'Notifikasi dibatalkan tanpa menghapus notifikasi lain.';
  }, refresh);

  const handleClearAll = () => confirmAction({
    title: 'Bersihkan Semua Pengingat',
    message: 'Batalkan semua notifikasi terjadwal dan hapus notifikasi dari baki sistem?',
    confirmText: 'Bersihkan',
    destructive: true,
    onConfirm: () => runAction('clear-all', async () => {
      await clearAllReminders();
      return 'Semua notifikasi terjadwal dibatalkan dan baki notifikasi dibersihkan.';
    }, refresh),
  });

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <NotificationPermissionCard permissionGranted={permissionGranted} busy={busyAction === 'permission'} onRequest={handlePermission} />
      <NotificationFeedback message={feedback} />
      <View style={styles.listHeader}>
        <Text style={styles.label}>Notifikasi Terjadwal ({scheduled.length})</Text>
        <View style={styles.actions}>
          <Pressable style={styles.iconBtn} onPress={() => { setIsRefreshing(true); refresh(); }} disabled={isRefreshing}>
            <Ionicons name="refresh-outline" size={16} color={colors.primary} />
          </Pressable>
          <Pressable style={[styles.iconBtn, styles.iconBtnDanger]} onPress={handleClearAll} disabled={isBusy || scheduled.length === 0}>
            <Ionicons name="trash-outline" size={16} color={colors.danger} />
          </Pressable>
        </View>
      </View>
      <View style={styles.card}>
        {isRefreshing ? (
          <View style={styles.emptyRow}><ActivityIndicator size="small" color={colors.primary} /><Text style={styles.emptyText}>Memuat daftar notifikasi...</Text></View>
        ) : scheduled.length === 0 ? (
          <View style={styles.emptyRow}><Ionicons name="alarm-outline" size={18} color={colors.textMuted} /><Text style={styles.emptyText}>Belum ada notifikasi terjadwal.</Text></View>
        ) : scheduled.map((request) => (
          <View key={request.identifier} style={styles.item}>
            <View style={styles.flex}>
              <Text style={styles.title}>{request.content.title ?? 'Tanpa judul'}</Text>
              <Text style={styles.body} numberOfLines={2}>{request.content.body ?? ''}</Text>
              <Text style={styles.meta}>{describeTrigger(request)} • ID: {request.identifier}</Text>
            </View>
            <Pressable style={styles.cancelBtn} onPress={() => handleCancelSpecific(request.identifier)} disabled={isBusy}>
              {busyAction === `cancel-${request.identifier}`
                ? <ActivityIndicator size="small" color={colors.danger} />
                : <Ionicons name="close-circle-outline" size={22} color={colors.danger} />}
            </Pressable>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 18, paddingBottom: 40 },
  flex: { flex: 1 },
  label: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, letterSpacing: 0.5, textTransform: 'uppercase', marginBottom: 8 },
  listHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  actions: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  iconBtn: { width: 32, height: 32, borderRadius: 8, backgroundColor: colors.primarySoft, justifyContent: 'center', alignItems: 'center' },
  iconBtnDanger: { backgroundColor: colors.dangerSoft },
  card: { backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 16 },
  emptyRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  emptyText: { fontSize: 12, color: colors.textSecondary },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
  title: { fontSize: 13, fontWeight: '600', color: colors.textPrimary },
  body: { fontSize: 11, color: colors.textSecondary, marginTop: 2 },
  meta: { fontSize: 10, color: colors.textMuted, marginTop: 4 },
  cancelBtn: { width: 34, height: 34, borderRadius: 8, backgroundColor: colors.dangerSoft, justifyContent: 'center', alignItems: 'center' },
});
