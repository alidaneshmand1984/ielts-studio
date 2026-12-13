import { describe, expect, it } from 'vitest';
import { WRITING_PROMPTS } from '../src/data/prompts';
import { compareWritingDrafts, evaluateWritingOffline } from '../src/engine/writingAnalyzer';
import { WritingDraft } from '../src/types/ielts';

describe('writingAnalyzer (Cambridge Write & Improve + IELTS Flex)', () => {
  const task2Prompt = WRITING_PROMPTS.find((p) => p.taskType === 'task2')!;
  const task1Academic = WRITING_PROMPTS.find((p) => p.taskType === 'academic_task1')!;

  it('detects grammar, spelling, informal register, and weak-phrase spans with accurate offsets', () => {
    const roughEssay =
      "Nowadays, a lot of companies let workers work from home. I think it's a very good idea although there is many issues. Staff discuss about communication and despite of problems, the enviroment gets better.";

    const evalResult = evaluateWritingOffline(roughEssay, task2Prompt);

    expect(evalResult.meetsWordCount).toBe(false);
    expect(evalResult.overallBand).toBeLessThanOrEqual(6.0);
    expect(evalResult.annotations.length).toBeGreaterThanOrEqual(6);

    // Verify every annotation slice matches the exact character span in original text
    for (const ann of evalResult.annotations) {
      expect(roughEssay.slice(ann.start, ann.end)).toBe(ann.matchedText);
      expect(ann.hint.length).toBeGreaterThan(5);
      expect(ann.suggestion.length).toBeGreaterThan(0);
    }

    const rulesFound = evalResult.annotations.map((a) => a.ruleTitle);
    expect(rulesFound).toContain('IELTS Spelling Accuracy');
    expect(rulesFound).toContain('Formal Register Check');
    expect(rulesFound).toContain('Preposition with "discuss"');
    expect(rulesFound).toContain('Preposition with "despite"');
  });

  it('awards Band 7.5+ to well-structured high-band Task 2 essays and validates all prompt sampleDrafts meet IELTS minWords', () => {
    for (const p of WRITING_PROMPTS) {
      const ev = evaluateWritingOffline(p.sampleDraft, p);
      expect(ev.meetsWordCount).toBe(true);
      expect(ev.overallBand).toBeGreaterThanOrEqual(7.5);
    }

    const strongEval = evaluateWritingOffline(task2Prompt.sampleDraft, task2Prompt);
    expect(strongEval.paragraphCount).toBeGreaterThanOrEqual(4);
    expect(strongEval.criteria.grammar.band).toBeGreaterThanOrEqual(7.5);
    expect(strongEval.sentences.some((s) => s.quality === 'strong')).toBe(true);
  });

  it('penalizes missing Overview in Academic Task 1 and rewards clear Overview + data', () => {
    const noOverview =
      'The chart shows renewable energy in Germany, Spain, UK, and Japan. Germany had 17% in 2010 and 58% in 2025. Spain had 33% in 2010 and 56% in 2025. UK had 7% and 51%. Japan had 10% and 29%.';
    const evalNoOverview = evaluateWritingOffline(noOverview, task1Academic);
    const evalWithOverview = evaluateWritingOffline(task1Academic.sampleDraft, task1Academic);

    expect(evalNoOverview.errorCategoryCounts.task_overview).toBe(1);
    expect(evalWithOverview.criteria.task.band).toBeGreaterThan(evalNoOverview.criteria.task.band);
  });

  it('computes positive draft-to-draft delta when revising a weak draft into a strong draft', () => {
    const draft1Text =
      "Nowadays, a lot of companies let staff work from home. I think it's a very good idea although there is many challenges. People discuss about the enviroment and don't commute.";
    const draft1: WritingDraft = {
      draftNumber: 1,
      createdAt: '2026-12-01T10:00:00Z',
      text: draft1Text,
      durationSeconds: 600,
      evaluation: evaluateWritingOffline(draft1Text, task2Prompt),
    };
    const draft2: WritingDraft = {
      draftNumber: 2,
      createdAt: '2026-12-02T10:00:00Z',
      text: task2Prompt.sampleDraft,
      durationSeconds: 700,
      evaluation: evaluateWritingOffline(task2Prompt.sampleDraft, task2Prompt),
    };

    const delta = compareWritingDrafts(draft1, draft2);
    expect(delta.bandDelta).toBeGreaterThanOrEqual(1.5);
    expect(delta.annotationDelta).toBeLessThan(0);
    expect(delta.wordDelta).toBeGreaterThan(150);
  });
});
