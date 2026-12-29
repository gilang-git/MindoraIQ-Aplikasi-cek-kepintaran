import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { getCategories, getTotalQuestionCount } from '../../database/questionBank';
import { CategoryItem } from '../../types/quiz';
import { colors, globalStyles } from '../../styles';
import { useQuiz } from '../../context/QuizContext';
import CategoryGrid from '../../components/CategoryGrid';
import PrimaryButton from '../../components/PrimaryButton';

interface ConfirmationData {
  id: string;
  name: string;
  count: number;
  description: string;
}

export default function CategoryScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ open?: string }>();
  const { userName } = useQuiz();
  const [selectedCategory, setSelectedCategory] = useState<ConfirmationData | null>(null);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [totalQuestions, setTotalQuestions] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const handleOpenConfirm = useCallback(
    (categoryId: string) => {
      const cat = categories.find((c) => c.id === categoryId);
      if (cat) {
        setSelectedCategory({
          id: cat.id,
          name: cat.name,
          count: cat.questionCount,
          description: cat.description,
        });
      }
    },
    [categories]
  );

  const handleOpenConfirmAll = useCallback(() => {
    setSelectedCategory({
      id: 'all',
      name: 'Semua Materi (Campuran)',
      count: totalQuestions,
      description: 'Mencakup gabungan soal Logika, Pola Angka, Penalaran Verbal, dan Pola Gambar sekaligus.',
    });
  }, [totalQuestions]);

  useEffect(() => {
    let isActive = true;

    (async () => {
      try {
        const [loadedCategories, count] = await Promise.all([
          getCategories(),
          getTotalQuestionCount(),
        ]);
        if (!isActive) return;
        setCategories(loadedCategories);
        setTotalQuestions(count);
      } catch (error) {
        console.warn('Gagal memuat bank soal dari Supabase:', error);
      } finally {
        if (isActive) setIsLoading(false);
      }
    })();

    return () => {
      isActive = false;
    };
  }, []);

  useEffect(() => {
    if (isLoading || !params.open) return undefined;

    let isActive = true;

    // Membuka modal konfirmasi berdasarkan parameter route (?open=...) dari deep link.
    if (isActive) {
      if (params.open === 'all') {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- sinkronisasi dari navigation param, bukan derived state biasa
        handleOpenConfirmAll();
      } else {
        handleOpenConfirm(params.open);
      }
    }

    return () => {
      isActive = false;
    };
  }, [params.open, isLoading, handleOpenConfirm, handleOpenConfirmAll]);

  const handleStartQuiz = () => {
    if (!selectedCategory) return;
    const catId = selectedCategory.id;
    setSelectedCategory(null);
    router.push({
      pathname: '/quiz',
      params: { category: catId },
    });
  };

  const handleCloseModal = () => {
    setSelectedCategory(null);
  };

  return (
    <View style={styles.outerContainer}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator
      >
        <View style={styles.topInfo}>
          <Text style={styles.pageTitle}>Mau latihan apa hari ini?</Text>
          <Text style={styles.pageSubtitle}>
            Pilih latihan campuran atau fokus pada satu kategori.
          </Text>
        </View>

        <Pressable accessibilityRole="button" disabled={!totalQuestions} style={styles.allBox} onPress={handleOpenConfirmAll}>
          <View style={styles.allHeader}>
            <View style={styles.allTag}>
              <Text style={styles.allTagText}>Latihan lengkap</Text>
            </View>
            <Text style={styles.allBadge}>{totalQuestions} soal</Text>
          </View>

          <Text style={styles.allTitle}>Semua Materi (Campuran)</Text>
          <Text style={styles.allDesc}>
            Mencakup gabungan soal Logika, Pola Angka, Penalaran Verbal, dan Pola Gambar sekaligus.
          </Text>

          <View style={styles.allFooter}>
            <Text style={styles.startLink}>Mulai Seluruh Soal</Text>
            <Ionicons name="arrow-forward" size={16} color={colors.primaryLight} />
          </View>
        </Pressable>

        <View style={styles.dividerBlock}>
          <View style={styles.line} />
          <Text style={styles.dividerText}>PER KATEGORI</Text>
          <View style={styles.line} />
        </View>

        {isLoading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="small" color={colors.primaryLight} />
            <Text style={styles.loadingText}>Memuat soal…</Text>
          </View>
        ) : !categories.length ? (
          <Text style={globalStyles.body}>Soal belum tersedia. Periksa koneksi internetmu.</Text>
        ) : (
          <CategoryGrid items={categories} onSelect={handleOpenConfirm} detailed />
        )}
      </ScrollView>

      {selectedCategory && (
        <Modal
          visible={true}
          transparent
          animationType="fade"
          onRequestClose={handleCloseModal}
        >
          <ScrollView style={styles.overlay} contentContainerStyle={styles.modalBackdrop}>
            <View style={styles.modalCard}>
              <View style={styles.modalIconWrap}>
                <Ionicons name="clipboard-outline" size={26} color={colors.primaryLight} />
              </View>

              <Text style={styles.modalTitle}>Konfirmasi Mulai Tes</Text>
              <Text style={styles.modalSubtitle}>
                Periksa rincian sesi tes berikut sebelum Anda mulai mengerjakan.
              </Text>

              <View style={styles.modalDetailsBox}>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Kategori</Text>
                  <Text style={styles.detailValueHighlight}>{selectedCategory.name}</Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Jumlah Soal</Text>
                  <Text style={styles.detailValue}>{selectedCategory.count} Butir Soal</Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Nama Peserta</Text>
                  <Text style={styles.detailValue}>{userName}</Text>
                </View>

                <View style={[styles.detailRow, { borderBottomWidth: 0 }]}>
                  <Text style={styles.detailLabel}>Format Ujian</Text>
                  <Text style={styles.detailValue}>Pilihan Ganda (Tunggal)</Text>
                </View>
              </View>

              <View style={styles.modalNotice}>
                <Ionicons name="information-circle-outline" size={16} color={colors.primaryLight} />
                <Text style={styles.modalNoticeText}>
                  Setiap butir soal wajib dijawab sebelum lanjut. Skor akhir dihitung otomatis setelah pengerjaan selesai.
                </Text>
              </View>

              <View style={styles.modalActionCol}>
                <PrimaryButton
                  title="Mulai latihan"
                  icon="play"
                  onPress={handleStartQuiz}
                  size="lg"
                />
                <PrimaryButton
                  title="Batal"
                  variant="outline"
                  onPress={handleCloseModal}
                  style={styles.cancelBtn}
                />
              </View>
            </View>
          </ScrollView>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: { ...globalStyles.page, maxWidth: 960 },
  topInfo: {
    marginBottom: 16,
  },
  pageTitle: globalStyles.heading,
  pageSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 18,
    marginTop: 4,
  },
  allBox: {
    backgroundColor: colors.primarySoft,
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1.5,
    borderColor: colors.primaryBorder,
  },
  allHeader: {
    flexWrap: 'wrap',
    gap: 6,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  allTag: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
  },
  allTagText: {
    fontSize: 11,
    color: colors.primaryLight,
    fontWeight: '600',
  },
  allBadge: {
    fontSize: 12,
    color: colors.primaryLight,
    fontWeight: '600',
  },
  allTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 6,
  },
  allDesc: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 18,
    marginBottom: 14,
  },
  allFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 10,
  },
  startLink: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primaryLight,
  },
  dividerBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 12,
    gap: 10,
  },
  line: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  dividerText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textMuted,
    letterSpacing: 0.5,
  },
  loadingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
  },
  loadingText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  overlay: { flex: 1, backgroundColor: 'rgba(20, 16, 60, 0.6)' },
  modalBackdrop: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 460,
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: 20,
    alignItems: 'center',
  },
  modalIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  modalSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 16,
    lineHeight: 18,
  },
  modalDetailsBox: {
    width: '100%',
    backgroundColor: colors.surfaceAlt,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
  },
  detailRow: {
    flexWrap: 'wrap',
    gap: 6,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  detailLabel: {
    fontSize: 12,
    color: colors.textMuted,
  },
  detailValue: {
    flexShrink: 1,
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  detailValueHighlight: {
    flexShrink: 1,
    fontSize: 13,
    fontWeight: '700',
    color: colors.primaryLight,
  },
  modalNotice: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    padding: 10,
    borderRadius: 10,
    marginBottom: 18,
    width: '100%',
  },
  modalNoticeText: {
    flex: 1,
    fontSize: 11,
    color: colors.textSecondary,
    lineHeight: 16,
  },
  modalActionCol: {
    width: '100%',
    gap: 8,
  },
  cancelBtn: {
    backgroundColor: colors.surfaceAlt,
  },
});
