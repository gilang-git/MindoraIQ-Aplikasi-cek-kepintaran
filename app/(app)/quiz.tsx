import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  useWindowDimensions,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { getCategories, getQuestions } from '../../database/questionBank';
import { CategoryItem, Question, QuizResult } from '../../types/quiz';
import { useQuiz } from '../../context/QuizContext';
import {
  calculateScore,
  formatQuizDate,
  generateResultId,
} from '../../utils/scoring';
import ProgressBar from '../../components/ProgressBar';
import QuestionCard from '../../components/QuestionCard';
import PrimaryButton from '../../components/PrimaryButton';
import { colors, globalStyles } from '../../styles';
import { confirmAction } from '../../utils/dialog';
import { notifyQuizFinished, requestQuizNotificationPermission } from '../../utils/quizFeedback';
import { captureTestLocation, requestLocationPermission } from '../../utils/location';

export default function QuizScreen() {
  const router = useRouter();
  const { width, fontScale } = useWindowDimensions();
  const scroll = React.useRef<React.ComponentRef<typeof ScrollView>>(null);
  const compact = width < 420 || fontScale > 1.2;
  const params = useLocalSearchParams<{ category?: string }>();
  const { addResult, userName, setTestLocation } = useQuiz();

  const [questions, setQuestions] = useState<Question[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [userAnswers, setUserAnswers] = useState<(number | null)[]>([]);
  const [validationWarning, setValidationWarning] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isLoadingQuestions, setIsLoadingQuestions] = useState<boolean>(true);
  const [allowNotification, setAllowNotification] = useState<boolean>(false);

  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [currentIndex, validationWarning]);

  // Setiap kali tes dimulai, minta izin GPS lalu notifikasi secara berurutan.
  useEffect(() => {
    let isActive = true;
    setTestLocation(null);

    (async () => {
      if (await requestLocationPermission()) {
        captureTestLocation()
          .then((location) => isActive && setTestLocation(location))
          .catch((error) => console.warn('Gagal mengambil lokasi tes:', error));
      }

      const isNotificationGranted = await requestQuizNotificationPermission();
      if (isActive) setAllowNotification(isNotificationGranted);
    })().catch((error) => console.warn('Gagal meminta izin tes:', error));

    return () => {
      isActive = false;
    };
  }, [setTestLocation]);

  useEffect(() => {
    let isActive = true;

    const loadQuestions = async () => {
      setIsLoadingQuestions(true);
      try {
        const targetCategory = params.category;
        const [allCategories, filtered] = await Promise.all([
          getCategories(),
          getQuestions(targetCategory),
        ]);

        const finalQuestions = filtered.length > 0 ? filtered : await getQuestions();

        if (!isActive) return;
        setCategories(allCategories);
        setQuestions(finalQuestions);
        setCurrentIndex(0);
        setUserAnswers(new Array(finalQuestions.length).fill(null));
        setValidationWarning(null);
      } catch (error) {
        console.warn('Gagal memuat soal dari Supabase:', error);
      } finally {
        if (isActive) setIsLoadingQuestions(false);
      }
    };

    loadQuestions();

    return () => {
      isActive = false;
    };
  }, [params.category]);

  if (isLoadingQuestions || questions.length === 0) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.loadingText}>Memuat butir soal dari Supabase...</Text>
      </View>
    );
  }

  const currentQuestion = questions[currentIndex];
  const selectedOption = userAnswers[currentIndex];
  const isLastQuestion = currentIndex === questions.length - 1;

  const categoryInfo = categories.find((c) => c.id === currentQuestion.category);
  const currentCategoryLabel =
    params.category === 'all'
      ? `Campuran: ${categoryInfo?.name || 'Kognitif'}`
      : categoryInfo?.name || 'Tes Kognitif';

  const handleSelectOption = (index: number) => {
    const updated = [...userAnswers];
    updated[currentIndex] = index;
    setUserAnswers(updated);
    if (validationWarning) {
      setValidationWarning(null);
    }
  };

  const handleNext = () => {
    if (selectedOption === null || selectedOption === undefined) {
      setValidationWarning('Pilih salah satu jawaban terlebih dahulu sebelum lanjut.');
      return;
    }

    setValidationWarning(null);
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    }
  };

  const handlePrevious = () => {
    setValidationWarning(null);
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
    }
  };

  const handleFinishQuiz = () => {
    if (selectedOption === null || selectedOption === undefined) {
      setValidationWarning('Pilih salah satu jawaban terlebih dahulu sebelum menyelesaikan tes.');
      return;
    }

    confirmAction({
      title: 'Konfirmasi Selesai Tes',
      message: 'Apakah Anda yakin ingin menyelesaikan seluruh soal dan melihat hasil evaluasi skor?',
      confirmText: 'Ya, Selesaikan',
      cancelText: 'Periksa Kembali',
      onConfirm: () => processFinishQuiz(),
    });
  };

  const processFinishQuiz = async () => {
    setIsSubmitting(true);
    setValidationWarning(null);

    let correctCount = 0;
    questions.forEach((q, idx) => {
      if (userAnswers[idx] === q.correctAnswer) {
        correctCount += 1;
      }
    });

    const scoreDetails = calculateScore(correctCount, questions.length);
    const newResultId = generateResultId();

    const categoryTitle =
      params.category === 'all'
        ? 'Simulasi Lengkap (Semua Materi)'
        : categoryInfo?.name || 'Tes Kognitif';

    const resultData: QuizResult = {
      id: newResultId,
      category: categoryTitle,
      totalQuestions: questions.length,
      correctAnswers: correctCount,
      percentage: scoreDetails.percentage,
      date: formatQuizDate(),
      userName,
      evaluation: scoreDetails.evaluationMessage,
    };

    await addResult(resultData);
    notifyQuizFinished(resultData, allowNotification);

    router.replace({
      pathname: '/result',
      params: { id: newResultId },
    });
  };

  return (
    <ScrollView
      ref={scroll}
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator
    >
      <ProgressBar
        current={currentIndex + 1}
        total={questions.length}
        categoryName={currentCategoryLabel}
      />

      {validationWarning ? (
        <View style={styles.warningBox}>
          <Ionicons name="alert-circle-outline" size={18} color={colors.danger} />
          <Text style={styles.warningText}>{validationWarning}</Text>
        </View>
      ) : null}

      <QuestionCard
        question={currentQuestion}
        selectedOption={selectedOption}
        onSelectOption={handleSelectOption}
        questionNumber={currentIndex + 1}
      />

      <View style={[styles.bottomNav, compact && styles.stacked]}>
        {currentIndex > 0 ? (
          <PrimaryButton
            title="Sebelumnya"
            variant="outline"
            icon="arrow-back"
            onPress={handlePrevious}
            style={compact ? undefined : styles.prevBtn}
          />
        ) : null}

        {isLastQuestion ? (
          <PrimaryButton
            title="Selesaikan Tes"
            icon="checkmark-done"
            variant="secondary"
            onPress={handleFinishQuiz}
            disabled={isSubmitting}
            style={compact ? undefined : styles.nextBtn}
          />
        ) : (
          <PrimaryButton
            title="Soal Berikutnya"
            icon="arrow-forward"
            onPress={handleNext}
            style={compact ? undefined : styles.nextBtn}
          />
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
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  loadingText: {
    fontSize: 15,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.dangerSoft,
    borderColor: colors.danger,
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
  },
  warningText: {
    flex: 1,
    color: colors.danger,
    fontSize: 13,
    fontWeight: '500',
  },
  stacked: { flexDirection: 'column-reverse' },
  bottomNav: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },
  prevBtn: {
    flex: 1,
  },
  nextBtn: {
    flex: 1,
  },
});
