import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { bandToCEFR, formatBand } from '../engine/bandMath';
import { AppTheme, getBandColor } from '../theme/tokens';

interface BandRingProps {
  band: number;
  targetBand?: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  theme: AppTheme;
}

export const BandRing: React.FC<BandRingProps> = ({
  band,
  targetBand = 7.5,
  size = 128,
  strokeWidth = 11,
  label = 'Estimated',
  theme,
}) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.min(1, Math.max(0, band / 9));
  const strokeDashoffset = circumference * (1 - progress);
  const ringColor = band > 0 ? getBandColor(band, theme) : theme.colors.borderStrong;

  // Target marker dot angle
  const targetAngle = (Math.min(9, targetBand) / 9) * 2 * Math.PI - Math.PI / 2;
  const targetX = size / 2 + radius * Math.cos(targetAngle);
  const targetY = size / 2 + radius * Math.sin(targetAngle);

  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={theme.colors.surfaceAlt}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={ringColor}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
        <Circle
          cx={targetX}
          cy={targetY}
          r={4.2}
          fill={theme.colors.amber}
          stroke={theme.colors.surface}
          strokeWidth={1.8}
        />
      </Svg>

      <View style={styles.center}>
        <Text style={[styles.smallLabel, { color: theme.colors.textMuted }]}>{label}</Text>
        <Text style={[styles.bandNum, { color: theme.colors.text }]}>{formatBand(band)}</Text>
        {band > 0 ? (
          <View style={[styles.cefrChip, { backgroundColor: theme.colors.primarySoft }]}>
            <Text style={[styles.cefrText, { color: theme.colors.primary }]}>
              CEFR {bandToCEFR(band)}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallLabel: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  bandNum: {
    fontSize: 30,
    fontWeight: '900',
    letterSpacing: -0.6,
    marginVertical: 1,
  },
  cefrChip: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  cefrText: {
    fontSize: 10,
    fontWeight: '800',
  },
});
