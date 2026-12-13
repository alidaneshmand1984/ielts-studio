import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppTheme } from '../theme/tokens';

interface WaveformVisualizerProps {
  levels: number[];
  isRecording: boolean;
  theme: AppTheme;
}

export const WaveformVisualizer: React.FC<WaveformVisualizerProps> = ({
  levels,
  isRecording,
  theme,
}) => {
  return (
    <View style={[styles.container, { backgroundColor: theme.colors.surfaceAlt }]}>
      {levels.map((level, idx) => {
        const height = Math.round(10 + level * 42);
        const barColor = isRecording
          ? idx % 3 === 0
            ? theme.colors.rose
            : theme.colors.accent
          : theme.colors.borderStrong;
        return (
          <View
            key={idx}
            style={[
              styles.bar,
              {
                height,
                backgroundColor: barColor,
                opacity: isRecording ? 0.92 : 0.45,
              },
            ]}
          />
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    height: 64,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
    paddingHorizontal: 14,
  },
  bar: {
    width: 4,
    borderRadius: 999,
  },
});
