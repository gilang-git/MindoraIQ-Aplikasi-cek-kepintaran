import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useQuiz } from '../../context/QuizContext';
import { QuizResult } from '../../types/quiz';
import { calculateScore } from '../../utils/scoring';
import PrimaryButton from '../../components/PrimaryButton';
import { colors, globalStyles } from '../../styles';
import { confirmAction } from '../../utils/dialog';

export default function HistoryScreen() {
  const router = useRouter();
  const { history, clearHistory, isSyncing } = useQuiz();

  const handleOpenDetail = (id: string) => {
    router.push({
      pathname: '/history/[id]',
      params: { id },
    });
  };

  const handleClearHistory = () => {
    confirmAction({
      title: 'Hapus Riwayat',
      message: 'Hapus semua catatan pengerjaan kuis pada sesi ini?',
      confirmText: 'Hapus',
      destructive: true,
      onConfirm: () => clearHistory(),
    });
  };

  const renderHistoryItem = ({ item }: { item: QuizResult }) => {
    const scoreDetails = calculateScore(item.correctAnswers, item.totalQuestions);

    return (
      <Pressable
        style={styles.cardItem}
        onPress={() => handleOpenDetail(item.id)}
      >
        <View style={styles.cardHeaderRow}>
          <Text style={styles.idText}>{item.id}</Text>
          <Text style={styles.dateText}>{item.date}</Text>
        </View>

        <Text style={styles.categoryTitle}>{item.category}</Text>

        <View style={styles.metricsRow}>
          <View style={styles.metricItem}>
            <Text style={styles.metricLabel}>Akurasi</Text>
            <Text style={[styles.percentageValue, { color: scoreDetails.badgeColor }]}>
              {item.percentage}%
            </Text>
          </View>

          <View style={styles.metricDivider} />

          <View style={styles.metricItem}>
            <Text style={styles.metricLabel}>Benar / Total</Text>
            <Text style={styles.metricValue}>
              {item.correctAnswers} / {item.totalQuestions}
            </Text>
          </View>

          <View style={styles.metricDivider} />

          <View style={styles.metricItem}>
            <Text style={styles.metricLabel}>Predikat</Text>
            <Text style={[styles.gradeLabel, { color: scoreDetails.badgeColor }]}>
              {scoreDetails.gradeLabel}
            </Text>
          </View>
        </View>

        <View style={styles.cardFooter}>
          <Text style={styles.footerHint}>Lihat hasil latihan</Text>
          <Ionicons name="chevron-forward" size={15} color={colors.primaryLight} />
        </View>
      </Pressable>
    );
  };

  return (
    <View style={styles.container}>
      {history.length > 0 ? (
        <FlatList
          data={history}
          keyExtractor={(item) => item.id}
          renderItem={renderHistoryItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator
          ListHeaderComponent={
            <View style={styles.headerRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>Riwayat latihan</Text>
                <View style={styles.subtitleRow}>
                  <Text style={styles.subtitle}>
                    Tersimpan {history.length} sesi tes
                  </Text>
                  {isSyncing && (
                    <>
                      <ActivityIndicator size="small" color={colors.primaryLight} />
                      <Text style={styles.syncText}>Menyinkronkan ke cloud...</Text>
                    </>
                  )}
                </View>
              </View>
              <Pressable accessibilityLabel="Hapus seluruh riwayat" accessibilityRole="button" style={styles.clearBtn} onPress={handleClearHistory}>
                <Ionicons name="trash-outline" size={18} color={colors.danger} />
              </Pressable>
            </View>
          }
        />
      ) : (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconCircle}>
            <Ionicons name="newspaper-outline" size={36} color={colors.primaryLight} />
          </View>
          <Text style={styles.emptyTitle}>Belum Ada Riwayat</Text>
          <Text style={styles.emptyDesc}>
            Hasil pengerjaan kuis Anda akan otomatis dicatat di sini.
          </Text>
          <PrimaryButton
            title="Mulai Kuis Pertama"
            icon="play"
            onPress={() => router.push('/category')}
            style={styles.emptyStartBtn}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  listContent: globalStyles.page,
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  subtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  subtitleRow: {
    flexWrap: 'wrap',
    gap: 6,
    flexDirection: 'row',
    alignItems: 'center',
  },
  syncText: {
    fontSize: 11,
    color: colors.primaryLight,
    fontWeight: '500',
  },
  clearBtn: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardItem: {
    ...globalStyles.card,
    marginBottom: 12,
  },
  cardHeaderRow: {
    flexWrap: 'wrap',
    gap: 6,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  idText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primaryLight,
  },
  dateText: {
    fontSize: 11,
    color: colors.textMuted,
  },
  categoryTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 12,
  },
  metricsRow: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceAlt,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'space-around',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  metricItem: {
    alignItems: 'center',
    flex: 1,
  },
  metricLabel: {
    fontSize: 10,
    color: colors.textMuted,
    marginBottom: 3,
    textTransform: 'uppercase',
    fontWeight: '600',
  },
  percentageValue: {
    fontSize: 17,
    fontWeight: '700',
  },
  metricValue: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  metricDivider: {
    width: 1,
    height: 22,
    backgroundColor: colors.border,
  },
  gradeLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  footerHint: {
    fontSize: 12,
    color: colors.primaryLight,
    fontWeight: '600',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
  },
  emptyIconCircle: {
    width: 68,
    height: 68,
    borderRadius: 20,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 6,
  },
  emptyDesc: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
  },
  emptyStartBtn: {
    width: '100%',
  },
});
