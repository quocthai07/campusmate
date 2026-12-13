import { Platform } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { useThemeMode } from '@/theme/provider';

const indigo = '#3949D6';
const reminderDot = '#F4A62A';

export function BrandMark({ size, tile = false }: { size: number; tile?: boolean }) {
  const dark = useThemeMode() === 'dark';
  const stroke = tile || dark ? '#FFFFFF' : indigo;
  return <Svg width={size} height={size} viewBox={tile ? '-28.1 -28.1 156.1 156.1' : '3.5 0.5 96 96'}
    {...(Platform.OS === 'web' ? { 'aria-hidden': true } : { accessible: false })}>
    {tile && <Rect x={-28.1} y={-28.1} width={156.1} height={156.1} rx={35.48} fill={indigo} />}
    <G fill="none" stroke={stroke} strokeWidth={13} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M77.6 73.1A36 36 0 1 1 77.6 26.9" />
      <Path d="M32 51L45 63L66 40" />
    </G>
    <Circle cx={88} cy={12} r={7.5} fill={reminderDot} />
  </Svg>;
}
