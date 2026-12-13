import { CEFRLevel } from '../types/ielts';

/**
 * Official IELTS band rounding rule:
 * Averages ending in .25 round up to .5; averages ending in .75 round up to the next whole band.
 * Implemented as Math.round(score * 2) / 2 clamped to [0, 9].
 */
export function roundToIeltsBand(raw: number): number {
  if (!Number.isFinite(raw)) return 0;
  const clamped = Math.max(0, Math.min(9, raw));
  return Math.round(clamped * 2) / 2;
}

export function averageIeltsBands(scores: number[]): number {
  const valid = scores.filter((s) => Number.isFinite(s) && s > 0);
  if (valid.length === 0) return 0;
  const mean = valid.reduce((acc, v) => acc + v, 0) / valid.length;
  return roundToIeltsBand(mean);
}

export function bandToCEFR(band: number): CEFRLevel {
  if (band >= 8.5) return 'C2';
  if (band >= 7.0) return 'C1';
  if (band >= 5.5) return 'B2';
  if (band >= 4.0) return 'B1';
  return 'A2';
}

export function formatBand(band: number): string {
  if (!Number.isFinite(band) || band <= 0) return '—';
  return band.toFixed(1);
}

export function formatBandDelta(delta: number): string {
  const rounded = Math.round(delta * 10) / 10;
  if (rounded > 0) return `+${rounded.toFixed(1)}`;
  if (rounded < 0) return rounded.toFixed(1);
  return '0.0';
}

export function clampBand(score: number, min = 4.0, max = 9.0): number {
  return roundToIeltsBand(Math.max(min, Math.min(max, score)));
}

export function getBandDescriptorLabel(band: number): string {
  if (band >= 8.5) return 'Expert User';
  if (band >= 7.5) return 'Very Good User';
  if (band >= 6.5) return 'Competent–Good User';
  if (band >= 5.5) return 'Modest–Competent';
  if (band >= 4.5) return 'Limited–Modest';
  return 'Foundation';
}
