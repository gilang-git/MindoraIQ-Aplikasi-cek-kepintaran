import React, { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View, ActivityIndicator, StyleSheet, Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as Notifications from 'expo-notifications';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { routeToMissionScreen } from '../lib/notificationService';
import { colors } from '../styles';

function RootLayoutNav() {
  const { session, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  // Penjaga gerbang navigasi: mengarahkan pengguna sesuai status otentikasinya.
  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = (segments[0] as string) === '(auth)';

    if (!session && !inAuthGroup) {
      router.replace('/login');
    } else if (session && inAuthGroup) {
      router.replace('/');
    }
  }, [session, isLoading, segments, router]);

  // Siklus hidup notifikasi: cold-start, foreground, dan background/tap.
  // Dijalankan setelah sesi selesai dimuat agar Stack sudah terpasang.
  useEffect(() => {
    if (Platform.OS === 'web' || isLoading) return;

    let isActive = true;

    // 4.1 Cold-start: aplikasi dibuka dari keadaan mati karena notifikasi diketuk.
    Notifications.getLastNotificationResponseAsync()
      .then((response) => {
        if (!response || !isActive) return;

        const data = response.notification.request.content.data;
        console.log('App launched from killed state by notification:', data);
        routeToMissionScreen(data);
        Notifications.clearLastNotificationResponse();
      })
      .catch((error) => console.warn('Gagal membaca respons cold-start:', error));

    // 4.1 Foreground: notifikasi tiba saat pengguna aktif di aplikasi.
    const notificationListener = Notifications.addNotificationReceivedListener(
      (notification) => {
        console.log('Foreground notification received:', notification.request.content);
      }
    );

    // 4.2 Background/tap: pengguna mengetuk banner di baki sistem.
    const responseListener = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        const data = response.notification.request.content.data;
        console.log('Notification tapped with payload:', data);
        routeToMissionScreen(data);
      }
    );

    // 4.4 Pembersihan langganan untuk mencegah kebocoran memori.
    return () => {
      isActive = false;
      notificationListener.remove();
      responseListener.remove();
    };
  }, [isLoading]);

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(app)" />
      <Stack.Screen name="(auth)/login" />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="dark" />
        <RootLayoutNav />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
