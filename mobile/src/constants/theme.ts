import { Platform } from 'react-native';
import tokens from '@/theme/tokens.json';

const colorSet = (mode: 'light' | 'dark') => ({
  ...tokens.colors[mode],
  backgroundElement: tokens.colors[mode].surfaceSecondary,
  backgroundSelected: tokens.colors[mode].primarySubtle,
});
export const Colors = { light: colorSet('light'), dark: colorSet('dark') };
export type AppColors = typeof Colors.light;
export type ThemeColor = keyof AppColors;
export const Spacing = {
  ...tokens.spacing,
  half: 2, one: 4, two: 8, three: 16, four: 24, five: 32, six: 64,
} as const;
export const Radius = tokens.radius;
export const Typography = tokens.typography;
export const Sizes = tokens.size;
export const Motion = tokens.motion;
export const SubjectColors = Object.values(tokens.subjects).map(subject => subject.color);
export const Fonts = {
  sans: 'Inter_400Regular', medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold', bold: 'Inter_700Bold',
  mono: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
};
export const MaxContentWidth = 640;
export const BottomTabInset = 0;
