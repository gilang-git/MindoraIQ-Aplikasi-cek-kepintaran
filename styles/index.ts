import { StyleSheet } from 'react-native';

export const colors = {
  primary: '#5544D9',
  primaryHover: '#4030B0',
  primaryLight: '#5544D9',
  primarySoft: '#EEEBFF',
  primaryBorder: '#B9B2FA',

  dark: '#1F2937',
  darkSurface: '#FFFFFF',
  darkBorder: '#E4E5F1',

  accent: '#087968',
  accentSoft: '#DDF7EF',
  accentLight: '#818CF8',

  success: '#067459',
  successSoft: 'rgba(16, 185, 129, 0.16)',
  warning: '#955405',
  warningSoft: 'rgba(245, 158, 11, 0.16)',
  danger: '#BD304B',
  dangerSoft: 'rgba(239, 68, 68, 0.16)',

  background: '#F6F7FC',
  surface: '#FFFFFF',
  surfaceAlt: '#F1F5F9',
  surfaceElevated: '#E2E8F0',
  border: '#E2E8F0',
  borderStrong: '#CBD5E1',

  textPrimary: '#191939',
  textSecondary: '#505477',
  textMuted: '#636885',
  textInverse: '#0B0F19',
  textOnPrimary: '#FFFFFF',
};

export const globalStyles = StyleSheet.create({
  page: {
    width: '100%',
    alignSelf: 'center',
    maxWidth: 784,
    paddingHorizontal: 18,
    paddingTop: 24,
    paddingBottom: 48,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heading: { fontWeight: '800', fontSize: 22, letterSpacing: -0.6, color: colors.textPrimary },
  body: { fontSize: 15, lineHeight: 22, color: colors.textSecondary },
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
  },
});
