import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Line,
  Polygon,
  Polyline,
  Rect,
  Text as SvgText,
} from 'react-native-svg';
import { AppTheme } from '../theme/tokens';
import {
  CriterionAverage,
  Task1ChartDataset,
  TrendPoint,
  WritingDraft,
} from '../types/ielts';

/** Academic IELTS Task 1 Data Visual (Bar or Multi-Line Chart) */
export const Task1DataVisual: React.FC<{
  dataset: Task1ChartDataset;
  theme: AppTheme;
}> = ({ dataset, theme }) => {
  const width = 320;
  const height = 195;
  const padLeft = 34;
  const padRight = 14;
  const padTop = 16;
  const padBottom = 28;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const allValues = dataset.series.flatMap((s) => s.values);
  const maxVal = Math.max(70, Math.ceil((Math.max(...allValues, 10) + 10) / 10) * 10);
  const gridTicks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <View
      style={[
        styles.chartBox,
        {
          backgroundColor: theme.colors.surfaceAlt,
          borderColor: theme.colors.border,
        },
      ]}
    >
      <Text style={[styles.chartTitle, { color: theme.colors.text }]}>{dataset.title}</Text>
      <Text style={[styles.chartSub, { color: theme.colors.textMuted }]}>{dataset.subtitle}</Text>

      <View style={styles.legendRow}>
        {dataset.series.map((s) => (
          <View key={s.name} style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: s.color }]} />
            <Text style={[styles.legendLabel, { color: theme.colors.textSecondary }]}>
              {s.name}
            </Text>
          </View>
        ))}
      </View>

      <View style={{ alignItems: 'center' }}>
        <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
          {gridTicks.map((t) => {
            const y = padTop + plotH * (1 - t);
            const labelVal = Math.round(maxVal * t);
            return (
              <React.Fragment key={t}>
                <Line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke={theme.colors.borderStrong}
                  strokeWidth={0.8}
                  strokeDasharray={t === 0 ? undefined : '3,3'}
                />
                <SvgText
                  x={padLeft - 6}
                  y={y + 3}
                  fontSize={9.5}
                  fill={theme.colors.textMuted}
                  textAnchor="end"
                >
                  {labelVal}
                  {dataset.unit}
                </SvgText>
              </React.Fragment>
            );
          })}

          {dataset.chartType === 'bar'
            ? dataset.labels.map((lbl, gIdx) => {
                const groupW = plotW / dataset.labels.length;
                const groupX = padLeft + gIdx * groupW;
                const innerPad = 10;
                const usableW = groupW - innerPad * 2;
                const barGap = 4;
                const barW =
                  (usableW - barGap * (dataset.series.length - 1)) /
                  Math.max(1, dataset.series.length);

                return (
                  <React.Fragment key={lbl}>
                    {dataset.series.map((s, sIdx) => {
                      const val = s.values[gIdx] ?? 0;
                      const h = (val / maxVal) * plotH;
                      const x = groupX + innerPad + sIdx * (barW + barGap);
                      const y = padTop + plotH - h;
                      return (
                        <React.Fragment key={`${lbl}-${s.name}`}>
                          <Rect
                            x={x}
                            y={y}
                            width={barW}
                            height={Math.max(2, h)}
                            rx={3}
                            fill={s.color}
                          />
                          <SvgText
                            x={x + barW / 2}
                            y={y - 3}
                            fontSize={8.2}
                            fontWeight="700"
                            fill={theme.colors.textSecondary}
                            textAnchor="middle"
                          >
                            {val}
                          </SvgText>
                        </React.Fragment>
                      );
                    })}
                    <SvgText
                      x={groupX + groupW / 2}
                      y={height - 8}
                      fontSize={10.5}
                      fontWeight="700"
                      fill={theme.colors.text}
                      textAnchor="middle"
                    >
                      {lbl}
                    </SvgText>
                  </React.Fragment>
                );
              })
            : (
              <>
                {dataset.labels.map((lbl, idx) => {
                  const x =
                    padLeft +
                    (idx / Math.max(1, dataset.labels.length - 1)) * plotW;
                  return (
                    <SvgText
                      key={lbl}
                      x={x}
                      y={height - 8}
                      fontSize={10}
                      fontWeight="700"
                      fill={theme.colors.text}
                      textAnchor="middle"
                    >
                      {lbl}
                    </SvgText>
                  );
                })}
                {dataset.series.map((s) => {
                  const coords = s.values.map((v, idx) => {
                    const x =
                      padLeft +
                      (idx / Math.max(1, dataset.labels.length - 1)) * plotW;
                    const y = padTop + plotH - (v / maxVal) * plotH;
                    return { x, y, v };
                  });
                  const pointsStr = coords.map((c) => `${c.x},${c.y}`).join(' ');
                  return (
                    <React.Fragment key={s.name}>
                      <Polyline
                        points={pointsStr}
                        fill="none"
                        stroke={s.color}
                        strokeWidth={2.5}
                        strokeLinejoin="round"
                      />
                      {coords.map((c, ci) => (
                        <Circle
                          key={ci}
                          cx={c.x}
                          cy={c.y}
                          r={3.5}
                          fill={s.color}
                          stroke={theme.colors.surface}
                          strokeWidth={1.3}
                        />
                      ))}
                    </React.Fragment>
                  );
                })}
              </>
            )}
        </Svg>
      </View>
    </View>
  );
};

/** Cambridge Write & Improve Draft-to-Draft Progress Curve */
export const IterationProgressChart: React.FC<{
  drafts: WritingDraft[];
  targetBand: number;
  theme: AppTheme;
}> = ({ drafts, targetBand, theme }) => {
  if (drafts.length === 0) return null;

  const width = 310;
  const height = 132;
  const padL = 34;
  const padR = 18;
  const xInset = 18;
  const padT = 20;
  const padB = 26;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const minBand = 4;
  const maxBand = 9;

  const yForBand = (b: number) =>
    padT + plotH - ((Math.max(minBand, Math.min(maxBand, b)) - minBand) / (maxBand - minBand)) * plotH;

  const usableW = Math.max(10, plotW - xInset * 2);
  const points = drafts.map((d, i) => {
    const x =
      drafts.length === 1
        ? padL + plotW / 2
        : padL + xInset + (i / (drafts.length - 1)) * usableW;
    return {
      x,
      y: yForBand(d.evaluation.overallBand),
      band: d.evaluation.overallBand,
      draftNum: d.draftNumber,
    };
  });

  const targetY = yForBand(targetBand);

  return (
    <View style={{ alignItems: 'center' }}>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        {[4, 5.5, 7, 8.5].map((b) => {
          const y = yForBand(b);
          return (
            <React.Fragment key={b}>
              <Line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                stroke={theme.colors.border}
                strokeWidth={1}
              />
              <SvgText
                x={padL - 5}
                y={y + 3}
                fontSize={9}
                fill={theme.colors.textMuted}
                textAnchor="end"
              >
                {b.toFixed(1)}
              </SvgText>
            </React.Fragment>
          );
        })}

        {/* Target Band Line */}
        <Line
          x1={padL}
          y1={targetY}
          x2={width - padR}
          y2={targetY}
          stroke={theme.colors.amber}
          strokeWidth={1.3}
          strokeDasharray="4,3"
        />

        {points.length > 1 ? (
          <Polyline
            points={points.map((p) => `${p.x},${p.y}`).join(' ')}
            fill="none"
            stroke={theme.colors.emerald}
            strokeWidth={2.8}
            strokeLinejoin="round"
          />
        ) : null}

        {points.map((p) => (
          <React.Fragment key={p.draftNum}>
            <Circle
              cx={p.x}
              cy={p.y}
              r={5}
              fill={theme.colors.emerald}
              stroke={theme.colors.surface}
              strokeWidth={2}
            />
            <SvgText
              x={p.x}
              y={p.y - 8}
              fontSize={10}
              fontWeight="800"
              fill={theme.colors.text}
              textAnchor="middle"
            >
              {p.band.toFixed(1)}
            </SvgText>
            <SvgText
              x={p.x}
              y={height - 7}
              fontSize={9.5}
              fontWeight="700"
              fill={theme.colors.textMuted}
              textAnchor="middle"
            >
              Draft {p.draftNum}
            </SvgText>
          </React.Fragment>
        ))}
      </Svg>
    </View>
  );
};

/** Progress Hub Chronological Band Trajectory Chart */
export const BandTrendChart: React.FC<{
  points: TrendPoint[];
  targetBand: number;
  theme: AppTheme;
}> = ({ points, targetBand, theme }) => {
  if (points.length === 0) {
    return (
      <Text style={[styles.emptyChart, { color: theme.colors.textMuted }]}>
        Complete a Speaking or Writing practice session to plot your band trajectory.
      </Text>
    );
  }

  const width = 324;
  const height = 180;
  const padL = 36;
  const padR = 18;
  const xInset = 14;
  const padT = 20;
  const padB = 28;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const minBand = 4;
  const maxBand = 9;

  const yFor = (b: number) =>
    padT + plotH - ((Math.max(minBand, Math.min(maxBand, b)) - minBand) / (maxBand - minBand)) * plotH;

  const usableW = Math.max(10, plotW - xInset * 2);
  const coords = points.map((pt, idx) => ({
    ...pt,
    x:
      points.length === 1
        ? padL + plotW / 2
        : padL + xInset + (idx / (points.length - 1)) * usableW,
    y: yFor(pt.band),
  }));

  const targetY = yFor(targetBand);

  return (
    <View>
      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: theme.colors.accent }]} />
          <Text style={[styles.legendLabel, { color: theme.colors.textSecondary }]}>Speaking</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: theme.colors.emerald }]} />
          <Text style={[styles.legendLabel, { color: theme.colors.textSecondary }]}>Writing</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDash, { backgroundColor: theme.colors.amber }]} />
          <Text style={[styles.legendLabel, { color: theme.colors.textSecondary }]}>
            Target ({targetBand.toFixed(1)})
          </Text>
        </View>
      </View>

      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        {[4, 5, 6, 7, 8, 9].map((b) => {
          const y = yFor(b);
          return (
            <React.Fragment key={b}>
              <Line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                stroke={theme.colors.border}
                strokeWidth={0.9}
              />
              <SvgText
                x={padL - 6}
                y={y + 3}
                fontSize={9}
                fill={theme.colors.textMuted}
                textAnchor="end"
              >
                {b}.0
              </SvgText>
            </React.Fragment>
          );
        })}

        <Line
          x1={padL}
          y1={targetY}
          x2={width - padR}
          y2={targetY}
          stroke={theme.colors.amber}
          strokeWidth={1.6}
          strokeDasharray="5,4"
        />

        {coords.length > 1 ? (
          <Polyline
            points={coords.map((c) => `${c.x},${c.y}`).join(' ')}
            fill="none"
            stroke={theme.colors.primary}
            strokeWidth={2.4}
            strokeLinejoin="round"
          />
        ) : null}

        {coords.map((c, idx) => {
          const color = c.skill === 'speaking' ? theme.colors.accent : theme.colors.emerald;
          const showXLabel =
            coords.length <= 6 || idx === 0 || idx === coords.length - 1 || idx % 2 === 0;
          return (
            <React.Fragment key={c.id}>
              <Circle
                cx={c.x}
                cy={c.y}
                r={4.8}
                fill={color}
                stroke={theme.colors.surface}
                strokeWidth={1.8}
              />
              <SvgText
                x={c.x}
                y={c.y - 8}
                fontSize={9}
                fontWeight="800"
                fill={theme.colors.text}
                textAnchor="middle"
              >
                {c.band.toFixed(1)}
              </SvgText>
              {showXLabel ? (
                <SvgText
                  x={c.x}
                  y={height - 8}
                  fontSize={8.5}
                  fill={theme.colors.textMuted}
                  textAnchor="middle"
                >
                  {c.label}
                </SvgText>
              ) : null}
            </React.Fragment>
          );
        })}
      </Svg>
    </View>
  );
};

/** 8-Axis IELTS Criteria Radar Chart (4 Speaking + 4 Writing) */
export const CriteriaRadarChart: React.FC<{
  criteria: CriterionAverage[];
  targetBand: number;
  theme: AppTheme;
}> = ({ criteria, targetBand, theme }) => {
  const size = 274;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = 76;
  const count = criteria.length;

  const pointAt = (index: number, bandVal: number) => {
    const angle = (index / count) * Math.PI * 2 - Math.PI / 2;
    const r = (Math.max(0, Math.min(9, bandVal)) / 9) * maxR;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    };
  };

  const rings = [3, 6, 9];
  const targetPolygon = criteria
    .map((_, i) => {
      const p = pointAt(i, targetBand);
      return `${p.x},${p.y}`;
    })
    .join(' ');

  const userPolygon = criteria
    .map((c, i) => {
      const p = pointAt(i, c.average > 0 ? c.average : 0.5);
      return `${p.x},${p.y}`;
    })
    .join(' ');

  return (
    <View style={{ alignItems: 'center' }}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {rings.map((ringBand) => {
          const poly = criteria
            .map((_, i) => {
              const p = pointAt(i, ringBand);
              return `${p.x},${p.y}`;
            })
            .join(' ');
          return (
            <Polygon
              key={ringBand}
              points={poly}
              fill="none"
              stroke={theme.colors.borderStrong}
              strokeWidth={0.9}
            />
          );
        })}

        {criteria.map((c, i) => {
          const edge = pointAt(i, 9);
          const lblPos = pointAt(i, 11.7);
          return (
            <React.Fragment key={c.key}>
              <Line
                x1={cx}
                y1={cy}
                x2={edge.x}
                y2={edge.y}
                stroke={theme.colors.border}
                strokeWidth={0.9}
              />
              <SvgText
                x={lblPos.x}
                y={lblPos.y + 3}
                fontSize={9.2}
                fontWeight="800"
                fill={c.skill === 'speaking' ? theme.colors.accent : theme.colors.emerald}
                textAnchor="middle"
              >
                {c.shortLabel}
              </SvgText>
            </React.Fragment>
          );
        })}

        {/* Target Band Reference Octagon */}
        <Polygon
          points={targetPolygon}
          fill="none"
          stroke={theme.colors.amber}
          strokeWidth={1.4}
          strokeDasharray="4,3"
        />

        {/* User Skill Polygon */}
        <Polygon
          points={userPolygon}
          fill={theme.colors.accent}
          fillOpacity={0.22}
          stroke={theme.colors.accent}
          strokeWidth={2.2}
        />

        {criteria.map((c, i) => {
          if (c.average <= 0) return null;
          const p = pointAt(i, c.average);
          return (
            <Circle
              key={c.key}
              cx={p.x}
              cy={p.y}
              r={3.5}
              fill={c.skill === 'speaking' ? theme.colors.accent : theme.colors.emerald}
              stroke={theme.colors.surface}
              strokeWidth={1.2}
            />
          );
        })}
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  chartBox: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 13,
    marginTop: 12,
  },
  chartTitle: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  chartSub: {
    fontSize: 11.5,
    marginTop: 2,
    marginBottom: 8,
  },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 6,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  legendDash: {
    width: 12,
    height: 2.5,
    borderRadius: 2,
  },
  legendLabel: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  emptyChart: {
    fontSize: 13,
    textAlign: 'center',
    paddingVertical: 20,
  },
});
