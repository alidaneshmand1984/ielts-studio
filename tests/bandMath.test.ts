import { describe, expect, it } from 'vitest';
import {
  averageIeltsBands,
  bandToCEFR,
  formatBand,
  formatBandDelta,
  roundToIeltsBand,
} from '../src/engine/bandMath';

describe('bandMath (Official IELTS half-band rules)', () => {
  it('rounds .25 up to .5 and .75 up to the next whole band', () => {
    expect(roundToIeltsBand(6.25)).toBe(6.5);
    expect(roundToIeltsBand(6.75)).toBe(7.0);
    expect(roundToIeltsBand(6.1)).toBe(6.0);
    expect(roundToIeltsBand(6.6)).toBe(6.5);
    expect(roundToIeltsBand(9.8)).toBe(9.0);
    expect(roundToIeltsBand(-1)).toBe(0);
  });

  it('computes IELTS overall averages accurately across 4 criteria', () => {
    // (6.5 + 6.5 + 6.0 + 6.0) / 4 = 6.25 -> 6.5
    expect(averageIeltsBands([6.5, 6.5, 6.0, 6.0])).toBe(6.5);
    // (7.0 + 7.0 + 6.5 + 6.5) / 4 = 6.75 -> 7.0
    expect(averageIeltsBands([7.0, 7.0, 6.5, 6.5])).toBe(7.0);
    expect(averageIeltsBands([])).toBe(0);
  });

  it('maps IELTS band scores to CEFR levels', () => {
    expect(bandToCEFR(8.5)).toBe('C2');
    expect(bandToCEFR(7.5)).toBe('C1');
    expect(bandToCEFR(6.0)).toBe('B2');
    expect(bandToCEFR(4.5)).toBe('B1');
    expect(bandToCEFR(3.5)).toBe('A2');
  });

  it('formats band numbers and deltas cleanly', () => {
    expect(formatBand(7.5)).toBe('7.5');
    expect(formatBand(0)).toBe('—');
    expect(formatBandDelta(0.5)).toBe('+0.5');
    expect(formatBandDelta(-0.5)).toBe('-0.5');
    expect(formatBandDelta(0)).toBe('0.0');
  });
});
