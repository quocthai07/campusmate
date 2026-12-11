import Svg, { Circle, Path } from 'react-native-svg';
import { Platform } from 'react-native';
import { useTheme } from '@/hooks/use-theme';

const paths = {
  home: 'm3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z',
  calendar: 'M7 3v4m10-4v4M3 11h18M7 15h3m4 0h3M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z',
  tasks: 'M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Zm.5 5L8 9.5l2.5-3M13 8h4m-10 7 1.5 1.5 2.5-3M13 15h4',
  book: 'M12 5C8 2 4 3 2 4v15c4-1.5 7-1 10 1 3-2 6-2.5 10-1V4c-4-1.5-7-1-10 1Zm0 0v15',
  focus: 'M9 2h6m-3 0v3m6 1 2-2M12 9v5l3 2',
  plus: 'M12 5v14M5 12h14', back: 'm14 5-7 7 7 7M7 12h13',
  chevron: 'm9 5 7 7-7 7', down: 'm6 9 6 6 6-6',
  clock: 'M12 7v5l3 2', pin: 'M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 0 1 14 0Z',
  filter: 'M4 6h16M7 12h10m-7 6h4', check: 'm5 12 4 4L19 6',
  play: 'm8 5 11 7-11 7Z', pause: 'M8 5v14M16 5v14',
  gift: 'M3 9h18v4H3Zm2 4v8h14v-8M12 9v12M12 9c-8 0-9-7-5-7 3 0 5 7 5 7Zm0 0s2-7 5-7c4 0 3 7-5 7Z',
  leaf: 'M20 3C8 1 2 7 5 14c3 8 15 5 15-11ZM5 20l10-10m-4 4v-4m0 4h4',
  file: 'M14 2H5a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9Zm0 0v7h7M7 14h10M7 18h7',
  upload: 'M12 16V3m-5 5 5-5 5 5M4 15v5a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-5',
  mail: 'M5 4h14a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3Zm-2 2 9 7 9-7',
  lock: 'M6 10h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Zm2 0V6a4 4 0 0 1 8 0v4m-4 5v3',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z',
  settings: 'm9 3-1 3-3 1-2 3 2 2-1 3 2 3 3-1 3 2 3-2 3 1 2-3-1-3 2-2-2-3-3-1-1-3Z',
  info: 'M12 11v6m0-11v1', refresh: 'M20 7v5h-5M4 17v-5h5m-5 0a8 8 0 0 1 14-5m2 5a8 8 0 0 1-14 5',
  cloudOff: 'm3 3 18 18M7 7a6 6 0 0 1 11 3 4 4 0 0 1 3 7M16 18H6a4 4 0 0 1-2-7',
  logout: 'M10 4H4v16h6m5-12 4 4-4 4m-6-4h10', close: 'm6 6 12 12M6 18 18 6',
} as const;
export type IconName = keyof typeof paths;
export function AppIcon({ name, size = 24, color }: { name: IconName; size?: number; color?: string }) {
  const theme = useTheme();
  const stroke = color ?? theme.text;
  return <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" {...(Platform.OS === 'web' ? { 'aria-hidden': true } : { accessible: false })}>
    <Path d={paths[name]} />
    {['clock', 'info'].includes(name) && <Circle cx={12} cy={12} r={9} />}
    {name === 'focus' && <Circle cx={12} cy={14} r={8} />}
    {['eye', 'settings'].includes(name) && <Circle cx={12} cy={name === 'settings' ? 11 : 12} r={3} />}
    {name === 'pin' && <Circle cx={12} cy={10} r={2.5} />}
  </Svg>;
}
