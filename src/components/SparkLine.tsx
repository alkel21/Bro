/**
 * Tiny SVG sparkline. Used to keep the bundle slim — Victory Native is
 * available for the bigger charts on the Stats screen.
 */
import React from 'react';
import { View, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg';

import { useTheme } from '@/context/ThemeContext';

interface SparkLineProps {
  data: number[];
  width?: number;
  height?: number;
  color?: string;
  style?: ViewStyle;
}

export const SparkLine: React.FC<SparkLineProps> = ({
  data,
  width = 280,
  height = 64,
  color,
  style,
}) => {
  const { colors } = useTheme();
  const stroke = color ?? colors.primary;

  if (!data.length) {
    return <View style={[{ width, height }, style]} />;
  }

  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  const stepX = data.length > 1 ? width / (data.length - 1) : width;

  const points = data.map((v, i) => {
    const x = i * stepX;
    const y = height - ((v - min) / span) * (height - 4) - 2;
    return [x, y] as const;
  });

  const linePath = points
    .map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`)
    .join(' ');
  const fillPath =
    `${linePath} L ${(width).toFixed(2)} ${height} L 0 ${height} Z`;

  return (
    <View style={style}>
      <Svg width={width} height={height}>
        <Defs>
          <SvgGradient id="sparkGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={stroke} stopOpacity={0.4} />
            <Stop offset="1" stopColor={stroke} stopOpacity={0} />
          </SvgGradient>
        </Defs>
        <Path d={fillPath} fill="url(#sparkGrad)" />
        <Path
          d={linePath}
          stroke={stroke}
          strokeWidth={2}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
};
