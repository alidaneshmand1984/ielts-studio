import { describe, expect, it } from 'vitest';
import { computeProgressAnalytics, createSeededDemoState } from '../src/engine/analytics';

describe('Progress Analytics Aggregator', () => {
  it('computes overall, speaking, writing bands, 8-axis criteria, trend, and recurring errors from seeded state', () => {
    const seeded = createSeededDemoState(new Date('2026-12-13T12:00:00Z'));
    const analytics = computeProgressAnalytics(seeded);

    expect(analytics.overallBand).toBeGreaterThanOrEqual(6.0);
    expect(analytics.speakingBand).toBeGreaterThanOrEqual(5.5);
    expect(analytics.writingBand).toBeGreaterThanOrEqual(6.5);
    expect(analytics.totalSessions).toBe(5); // 2 speaking + 3 writing drafts
    expect(analytics.criteriaBreakdown).toHaveLength(8);
    expect(analytics.trend.length).toBe(5);
    expect(analytics.weakestCriterion).not.toBeNull();
    expect(analytics.strongestCriterion).not.toBeNull();
    expect(analytics.topErrors.length).toBeGreaterThan(0);

    // Trend should be strictly chronological
    for (let i = 1; i < analytics.trend.length; i += 1) {
      expect(analytics.trend[i].dateISO >= analytics.trend[i - 1].dateISO).toBe(true);
    }
  });

  it('handles empty practice state safely without NaN values', () => {
    const empty = {
      ...createSeededDemoState(),
      speakingAttempts: [],
      writingSessions: [],
    };
    const analytics = computeProgressAnalytics(empty);

    expect(analytics.overallBand).toBe(0);
    expect(analytics.speakingBand).toBe(0);
    expect(analytics.writingBand).toBe(0);
    expect(analytics.totalSessions).toBe(0);
    expect(analytics.weakestCriterion).toBeNull();
    expect(analytics.topErrors).toEqual([]);
  });
});
