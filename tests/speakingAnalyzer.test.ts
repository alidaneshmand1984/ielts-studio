import { describe, expect, it } from 'vitest';
import { SPEAKING_PROMPTS } from '../src/data/prompts';
import { evaluateSpeakingOffline } from '../src/engine/speakingAnalyzer';

describe('speakingAnalyzer (Stimuler AI + IELTS Flex FlexCheck)', () => {
  const sprintPrompt = SPEAKING_PROMPTS[0];

  it('detects filler words with exact inline offsets and penalizes excessive fillers', () => {
    const hesitantSpeech =
      'Um, I think public parks are, uh, very important because, like, basically people feel stressed and, you know, the environment needs trees.';
    const result = evaluateSpeakingOffline(hesitantSpeech, 25, sprintPrompt);

    expect(result.fillerTotal).toBeGreaterThanOrEqual(4);
    expect(result.fillerBreakdown.length).toBeGreaterThanOrEqual(3);

    for (const item of result.fillerBreakdown) {
      for (const pos of item.positions) {
        expect(hesitantSpeech.slice(pos.start, pos.end).toLowerCase()).toBe(item.word);
      }
    }
    expect(result.pronunciationSpotter.some((p) => p.word === 'environment')).toBe(true);
  });

  it('classifies speaking pace (WPM) as too_slow, ideal, and too_fast accurately', () => {
    const sample = sprintPrompt.sampleTranscript;
    const words = sample.trim().split(/\s+/).length;

    const slow = evaluateSpeakingOffline(sample, Math.round((words / 85) * 60), sprintPrompt);
    const ideal = evaluateSpeakingOffline(sample, Math.round((words / 140) * 60), sprintPrompt);
    const fast = evaluateSpeakingOffline(sample, Math.round((words / 205) * 60), sprintPrompt);

    expect(slow.paceRating).toBe('too_slow');
    expect(ideal.paceRating).toBe('ideal');
    expect(fast.paceRating).toBe('too_fast');
    expect(ideal.criteria.fluency.band).toBeGreaterThanOrEqual(slow.criteria.fluency.band);
  });

  it('recognizes idiomatic phrases, academic vocabulary, and high-band delivery', () => {
    const sample = sprintPrompt.sampleTranscript;
    const result = evaluateSpeakingOffline(sample, 40, sprintPrompt);

    expect(result.idiomaticHits.length).toBeGreaterThanOrEqual(2);
    expect(result.academicHits.length).toBeGreaterThanOrEqual(5);
    expect(result.overallBand).toBeGreaterThanOrEqual(7.5);
    expect(result.pronunciationSpotter.length).toBeGreaterThanOrEqual(3);
  });
});
