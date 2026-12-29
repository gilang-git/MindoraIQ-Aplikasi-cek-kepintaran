import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';
import PrimaryButton from '../../components/PrimaryButton';
import { colors, globalStyles } from '../../styles';
import { confirmAction, showMessage } from '../../utils/dialog';
import {
  cancelSpecificReminder,
  clearAllReminders,
  completeMissionAndCancelAlert,
  getActiveReminderId,
  getNotificationPermissionGranted,
  getScheduledNotifications,
  requestNotificationPermission,
  scheduleDailyStudyReminder,
  scheduleDelayedNotification,
  scheduleFiveSecondNotification,
  scheduleInstantNotification,
  startMissionWithReminder,
} from '../../lib/notificationService';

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

export default function LocalNotificationsScreen() {
  const router = useRouter();
  const [permissionGranted, setPermissionGranted] = useState<boolean | null>(null);
  const [scheduled, setScheduled] = useState<Notifications.NotificationRequest[]>([]);
  const [activeMissionId, setActiveMissionId] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(true);

  const refreshState = useCallback(async () => {
    try {
      const [granted, requests, missionId] = await Promise.all([
        getNotificationPermissionGranted(),
        getScheduledNotifications(),
        getActiveReminderId(),
      ]);
      setPermissionGranted(granted);
      setScheduled(requests);
      setActiveMissionId(missionId);
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      refreshState();
    }, [refreshState])
  );

  const ensurePermissionForAction = async () => {
    if (await getNotificationPermissionGranted()) return;

    const granted = await requestNotificationPermission();
    if (!granted) {
      throw new Error('Izin notifikasi diperlukan agar notifikasi dapat tampil.');
    }
  };

  const runAction = async (
    actionKey: string,
    action: () => Promise<string | null | void>
  ) => {
    setBusyAction(actionKey);
    try {
      const message = await action();
      if (message) {
        setFeedback(message);
        showMessage('Berhasil', message);
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Terjadi kesalahan saat memproses notifikasi.';
      setFeedback(message);
      showMessage('Gagal', message);
    } finally {
      setBusyAction(null);
      await refreshState();
    }
  };

  const handleRequestPermission = () =>
    runAction('permission', async () => {
      const granted = await requestNotificationPermission();
      if (!granted) {
        throw new Error('Izin notifikasi belum diberikan. Aktifkan lewat Pengaturan.');
      }
      return 'Izin notifikasi aktif. Notifikasi lokal siap diuji.';
    });

  const handleInstant = () =>
    runAction('instant', async () => {
      await ensurePermissionForAction();
      const id = await scheduleInstantNotification();
      return `Notifikasi instan dikirim. ID: ${id}`;
    });

  const handleDelayed = () =>
    runAction('delayed', async () => {
      await ensurePermissionForAction();
      const id = await scheduleDelayedNotification(5);
      return `Notifikasi dijadwalkan 5 detik lagi. ID: ${id}`;
    });

  const handleDailyLunch = () =>
    runAction('daily-lunch', async () => {
      await ensurePermissionForAction();
      const id = await scheduleFiveSecondNotification(12, 0);
      return `Alarm harian 12:00 (DAILY trigger) dijadwalkan dan otomatis berulang. ID: ${id}`;
    });

  const handleDailyStudy = () =>
    runAction('daily-study', async () => {
      await ensurePermissionForAction();
      const id = await scheduleDailyStudyReminder(19, 0);
      return `Pengingat belajar harian 19:00 dijadwalkan. ID: ${id}`;
    });

  const handleStartMission = (seconds: number) =>
    runAction(`mission-${seconds}`, async () => {
      await ensurePermissionForAction();
      const id = await startMissionWithReminder(seconds);
      setActiveMissionId(id);
      const durationLabel = seconds >= 60 ? `${Math.round(seconds / 60)} menit` : `${seconds} detik`;
      return `Pengingat misi ${durationLabel} dijadwalkan. notificationId disimpan: ${id}`;
    });

  const handleCompleteMission = () =>
    runAction('complete-mission', async () => {
      const cancelledId = await completeMissionAndCancelAlert();
      if (!cancelledId) {
        throw new Error('Tidak ada pengingat misi aktif yang bisa dibatalkan.');
      }
      setActiveMissionId(null);
      return `Misi selesai! Pengingat dengan ID ${cancelledId} dibatalkan lebih awal.`;
    });

  const handleCancelSpecific = (notificationId: string) =>
    runAction(`cancel-${notificationId}`, async () => {
      await cancelSpecificReminder(notificationId);
      return `Notifikasi ${notificationId} dibatalkan tanpa menghapus notifikasi lain.`;
    });

  const handleClearAll = () => {
    confirmAction({
      title: 'Bersihkan Semua Pengingat',
      message: 'Batalkan semua notifikasi terjadwal dan hapus notifikasi dari baki sistem?',
      confirmText: 'Bersihkan',
      destructive: true,
      onConfirm: () =>
        runAction('clear-all', async () => {
          await clearAllReminders();
          setActiveMissionId(null);
          return 'Semua notifikasi terjadwal dibatalkan dan baki notifikasi dibersihkan.';
        }),
    });
  };

  const isBusy = busyAction !== null;
  const permissionLabel =
    permissionGranted === null
      ? 'Memeriksa...'
      : permissionGranted
        ? 'Aktif'
        : 'Belum diizinkan';

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator
    >
      <View style={styles.heroCard}>
        <View style={styles.heroRow}>
          <View style={styles.heroIcon}>
            <Ionicons name="notifications-outline" size={20} color={colors.primary} />
          </View>
          <View style={styles.heroText}>
            <Text style={styles.heroTitle}>Pengingat latihan</Text>
            <Text style={styles.heroDesc}>
              Kirim notifikasi uji atau jadwalkan pengingat harian.
            </Text>
          </View>
        </View>

        <View style={styles.permissionRow}>
          <Text style={styles.permissionLabel}>Izin notifikasi</Text>
          <View
            style={[
              styles.statusPill,
              permissionGranted ? styles.statusOk : styles.statusWarn,
            ]}
          >
            <Text
              style={[
                styles.statusPillText,
                permissionGranted ? styles.statusOkText : styles.statusWarnText,
              ]}
            >
              {permissionLabel}
            </Text>
          </View>
        </View>

        {!permissionGranted && permissionGranted !== null && (
          <PrimaryButton
            title="Minta Izin Notifikasi"
            icon="shield-checkmark-outline"
            onPress={handleRequestPermission}
            disabled={isBusy}
            style={styles.heroButton}
          />
        )}

        <PrimaryButton
          title="Kelola token push"
          icon="send-outline"
          variant="outline"
          onPress={() => router.push('/push')}
          style={styles.heroButton}
        />
      </View>

      {feedback && (
        <View style={styles.feedbackBox}>
          <Ionicons name="checkmark-circle-outline" size={18} color={colors.success} />
          <Text style={styles.feedbackText}>{feedback}</Text>
        </View>
      )}

      <Text style={styles.sectionLabel}>Pemicu Instan & Tertunda</Text>
      <View style={styles.card}>
        <PrimaryButton
          title="Kirim Notifikasi Instan"
          icon="flash-outline"
          onPress={handleInstant}
          disabled={isBusy}
        />
        <PrimaryButton
          title="Jadwalkan Notifikasi 5 Detik"
          icon="timer-outline"
          variant="outline"
          onPress={handleDelayed}
          disabled={isBusy}
          style={styles.cardButton}
        />
         <PrimaryButton
          title="codelab notifikasi 5 detik"
          icon="timer-outline"
          variant="outline"
          onPress={handleDelayed}
          disabled={isBusy}
          style={styles.cardButton}
        />
        <Text style={styles.helperText}>
          trigger: null untuk instan, TIME_INTERVAL 5 detik untuk tertunda.
        </Text>
      </View>

      <Text style={styles.sectionLabel}>Codelab 1 — Alarm Harian Berulang</Text>
      <View style={styles.card}>
        <PrimaryButton
          title="Alarm Harian 12:00 (Lunchtime)"
          icon="restaurant-outline"
          onPress={handleDailyLunch}
          disabled={isBusy}
        />
        <PrimaryButton
          title="Pengingat Belajar Harian 19:00"
          icon="book-outline"
          variant="outline"
          onPress={handleDailyStudy}
          disabled={isBusy}
          style={styles.cardButton}
        />
        <PrimaryButton
          title="codelab belajar 21.00"
          icon="book-outline"
          variant="outline"
          onPress={handleDailyStudy}
          disabled={isBusy}
          style={styles.cardButton}
        />
        <Text style={styles.helperText}>
          Trigger DAILY dengan hour dan minute. Notifikasi berulang otomatis setiap hari.
        </Text>
      </View>

      <Text style={styles.sectionLabel}>Codelab 2 — Misi & Pembatalan Spesifik</Text>
      <View style={styles.card}>
        <View style={styles.missionHeader}>
          <View style={styles.missionIcon}>
            <Ionicons name="flag-outline" size={18} color={colors.accent} />
          </View>
          <View style={styles.missionText}>
            <Text style={styles.missionTitle}>Misi Belajar 30 Menit</Text>
            <Text style={styles.missionDesc}>
              Jadwalkan pengingat, simpan notificationId, lalu batalkan sebelum berbunyi.
            </Text>
          </View>
        </View>

        <View style={styles.idBox}>
          <Text style={styles.idLabel}>activeReminderId</Text>
          <Text style={styles.idValue}>{activeMissionId ?? 'Belum ada pengingat aktif'}</Text>
        </View>

        <PrimaryButton
          title="Mulai Misi (30 Menit)"
          icon="time-outline"
          onPress={() => handleStartMission(1800)}
          disabled={isBusy}
        />
        <PrimaryButton
          title="Uji Cepat Pengingat (10 Detik)"
          icon="timer-outline"
          variant="outline"
          onPress={() => handleStartMission(10)}
          disabled={isBusy}
          style={styles.cardButton}
        />
        <PrimaryButton
          title="Selesaikan Misi & Batalkan Pengingat"
          icon="checkmark-done-outline"
          variant="secondary"
          onPress={handleCompleteMission}
          disabled={isBusy || !activeMissionId}
          style={styles.cardButton}
        />
        <Text style={styles.helperText}>
          Hanya notificationId milik misi ini yang dibatalkan lewat cancelScheduledNotificationAsync.
        </Text>
      </View>

      <View style={styles.listHeaderRow}>
        <Text style={styles.sectionLabel}>Notifikasi Terjadwal ({scheduled.length})</Text>
        <View style={styles.listActions}>
          <Pressable
            style={styles.iconButton}
            onPress={() => {
              setIsRefreshing(true);
              refreshState();
            }}
            disabled={isRefreshing}
          >
            <Ionicons name="refresh-outline" size={16} color={colors.primary} />
          </Pressable>
          <Pressable
            style={[styles.iconButton, styles.iconButtonDanger]}
            onPress={handleClearAll}
            disabled={isBusy || scheduled.length === 0}
          >
            <Ionicons name="trash-outline" size={16} color={colors.danger} />
          </Pressable>
        </View>
      </View>

      <View style={styles.card}>
        {isRefreshing ? (
          <View style={styles.emptyRow}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={styles.emptyText}>Memuat daftar notifikasi...</Text>
          </View>
        ) : scheduled.length === 0 ? (
          <View style={styles.emptyRow}>
            <Ionicons name="alarm-outline" size={18} color={colors.textMuted} />
            <Text style={styles.emptyText}>Belum ada notifikasi terjadwal.</Text>
          </View>
        ) : (
          scheduled.map((request) => (
            <View key={request.identifier} style={styles.scheduleItem}>
              <View style={styles.scheduleInfo}>
                <Text style={styles.scheduleTitle}>
                  {request.content.title ?? 'Tanpa judul'}
                </Text>
                <Text style={styles.scheduleBody} numberOfLines={2}>
                  {request.content.body ?? ''}
                </Text>
                <Text style={styles.scheduleMeta}>
                  {describeTrigger(request)} • ID: {request.identifier}
                </Text>
              </View>
              <Pressable
                style={styles.cancelButton}
                onPress={() => handleCancelSpecific(request.identifier)}
                disabled={isBusy}
              >
                {busyAction === `cancel-${request.identifier}` ? (
                  <ActivityIndicator size="small" color={colors.danger} />
                ) : (
                  <Ionicons name="close-circle-outline" size={22} color={colors.danger} />
                )}
              </Pressable>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: globalStyles.page,
  heroCard: {
    ...globalStyles.card,
    marginBottom: 14,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  heroIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: colors.primarySoft,
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroText: {
    flex: 1,
  },
  heroTitle: globalStyles.heading,
  heroDesc: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
    marginTop: 2,
  },
  permissionRow: {
    flexWrap: 'wrap',
    gap: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    marginBottom: 4,
  },
  permissionLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusOk: {
    backgroundColor: colors.successSoft,
  },
  statusWarn: {
    backgroundColor: colors.warningSoft,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  statusOkText: {
    color: colors.success,
  },
  statusWarnText: {
    color: colors.warning,
  },
  heroButton: {
    marginTop: 10,
  },
  feedbackBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: colors.successSoft,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.success,
    padding: 12,
    marginBottom: 14,
  },
  feedbackText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    color: colors.textPrimary,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  card: {
    ...globalStyles.card,
    marginBottom: 18,
  },
  cardButton: {
    marginTop: 10,
  },
  helperText: {
    fontSize: 11,
    lineHeight: 16,
    color: colors.textMuted,
    marginTop: 10,
  },
  missionHeader: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  missionIcon: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: colors.accentSoft,
    justifyContent: 'center',
    alignItems: 'center',
  },
  missionText: {
    flex: 1,
  },
  missionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  missionDesc: {
    fontSize: 11,
    lineHeight: 16,
    color: colors.textSecondary,
    marginTop: 1,
  },
  idBox: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 10,
    marginBottom: 12,
  },
  idLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  idValue: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textPrimary,
    marginTop: 2,
  },
  listHeaderRow: {
    flexWrap: 'wrap',
    gap: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  listActions: {
    flexDirection: 'row',
    gap: 8,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: colors.primarySoft,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconButtonDanger: {
    backgroundColor: colors.dangerSoft,
  },
  emptyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  emptyText: {
    flex: 1,
    fontSize: 12,
    color: colors.textSecondary,
  },
  scheduleItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  scheduleInfo: {
    flex: 1,
  },
  scheduleTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  scheduleBody: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  scheduleMeta: {
    fontSize: 10,
    color: colors.textMuted,
    marginTop: 4,
  },
  cancelButton: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: colors.dangerSoft,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
