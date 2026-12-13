import {
  ACADEMIC_WORDS,
  COHESIVE_DEVICES,
  FILLER_WORDS,
  IDIOMATIC_SPEAKING_EXPRESSIONS,
  PRONUNCIATION_DICTIONARY,
  WEAK_PHRASE_UPGRADES,
} from '../data/linguistics';
import {
  FillerWordOccurrence,
  PronunciationItem,
  SpeakingEvaluation,
  SpeakingPrompt,
  VocabularyUpgrade,
} from '../types/ielts';
import { averageIeltsBands, bandToCEFR, clampBand } from './bandMath';

const SPOKEN_GRAMMAR_CHECKS: Array<{ regex: RegExp; key: string; label: string }> = [
  { regex: /\b(he|she|it) (don't|have|go|make|like|want)\b/gi, key: 'grammar_agreement', label: '3rd-person singular verb' },
  { regex: /\bmore (better|easier|cheaper|faster|worse)\b/gi, key: 'grammar_agreement', label: 'Double comparative' },
  { regex: /\b(informations|advices|equipments|peoples|childrens)\b/gi, key: 'articles_nouns', label: 'Uncountable/irregular noun' },
  { regex: /\bdiscuss about\b|\bdespite of\b|\bdepend of\b/gi, key: 'prepositions', label: 'Preposition collocation' },
  { regex: /\bdidn't (went|saw|did|came|made|had)\b/gi, key: 'grammar_agreement', label: 'Past tense after "didn\'t"' },
];

const COMPLEX_SPEAKING_STRUCTURES =
  /\b(although|even though|whereas|while|if i were|would have|used to|not only|which|who|whose|on top of that|having said that|looking back|provided that|in order to)\b/gi;

function tokenizeWords(text: string): string[] {
  return (text.toLowerCase().match(/[a-z]+(?:'[a-z]+)?/g) ?? []).filter(Boolean);
}

export function evaluateSpeakingOffline(
  transcript: string,
  durationSeconds: number,
  prompt: SpeakingPrompt
): SpeakingEvaluation {
  const normalized = transcript.trim();
  const safeDuration = Math.max(5, Math.round(durationSeconds));
  const words = tokenizeWords(normalized);
  const wordCount = words.length;
  const minutes = safeDuration / 60;
  const wpm = wordCount > 0 ? Math.round(wordCount / minutes) : 0;

  let paceRating: 'too_slow' | 'ideal' | 'too_fast' = 'ideal';
  if (wpm < 110) paceRating = 'too_slow';
  else if (wpm > 168) paceRating = 'too_fast';

  const lower = normalized.toLowerCase();
  const errorCategoryCounts: Record<string, number> = {};
  const bumpError = (key: string, amount = 1) => {
    errorCategoryCounts[key] = (errorCategoryCounts[key] ?? 0) + amount;
  };

  // 1. Stimuler-style Filler Word Radar with character offsets
  const fillerBreakdown: FillerWordOccurrence[] = [];
  let fillerTotal = 0;

  for (const filler of FILLER_WORDS) {
    const escaped = filler.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // For "like", avoid counting legitimate verbs ("I would like", "looks like", "things like")
    const regex =
      filler === 'like'
        ? /(?:^|,\s*|\s)(like)(?=,|\s+(?:um|uh|you know|the|a|i|it|they|we|really|so|very))/gi
        : new RegExp(`\\b(${escaped})\\b`, 'gi');

    const positions: Array<{ start: number; end: number }> = [];
    let match: RegExpExecArray | null;
    while ((match = regex.exec(normalized)) !== null) {
      const target = match[1] ?? match[0];
      const offsetInMatch = match[0].toLowerCase().lastIndexOf(target.toLowerCase());
      const start = match.index + Math.max(0, offsetInMatch);
      positions.push({ start, end: start + target.length });
    }
    if (positions.length > 0) {
      fillerBreakdown.push({ word: filler, count: positions.length, positions });
      fillerTotal += positions.length;
    }
  }
  fillerBreakdown.sort((a, b) => b.count - a.count);
  const fillerRatePerMin = Math.round((fillerTotal / Math.max(0.25, minutes)) * 10) / 10;
  if (fillerTotal > 0) bumpError('filler_words', fillerTotal);

  // 2. Hesitation / Pause Estimate
  const explicitPauses = (normalized.match(/\.\.\.|—|--|\(pause\)/g) ?? []).length;
  const stutters = (normalized.match(/\b([a-z]+)\s+\1\b/gi) ?? []).length;
  const slowPauseBonus = wpm > 0 && wpm < 105 ? Math.round((105 - wpm) / 15) : 0;
  const estimatedPauses = explicitPauses + stutters + slowPauseBonus;
  if (paceRating !== 'ideal') bumpError('speaking_pace');

  // 3. Lexical Diversity, Academic & Idiomatic Expressions
  const uniqueWords = new Set(words);
  const lexicalDiversity = wordCount > 0 ? Math.round((uniqueWords.size / wordCount) * 100) / 100 : 0;

  const idiomaticHits = IDIOMATIC_SPEAKING_EXPRESSIONS.filter((expr) => {
    const escaped = expr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`\\b${escaped}\\b`, 'i').test(lower);
  });

  const academicSet = new Set<string>();
  for (const w of words) {
    const stem = w.replace(/(ing|ed|es|s|ly)$/, '');
    if (ACADEMIC_WORDS.has(w) || (stem.length >= 4 && ACADEMIC_WORDS.has(stem))) {
      academicSet.add(w);
    }
  }
  const academicHits = [...academicSet];

  const discourseHits = COHESIVE_DEVICES.filter((d) => {
    const escaped = d.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`\\b${escaped}\\b`, 'i').test(lower);
  });

  // 4. Vocabulary Upgrades
  const upgrades: VocabularyUpgrade[] = [];
  for (const rule of WEAK_PHRASE_UPGRADES) {
    rule.pattern.lastIndex = 0;
    const m = rule.pattern.exec(normalized);
    if (m) {
      upgrades.push({
        original: m[0],
        upgrade: rule.upgrade,
        bandLevel: rule.bandLevel,
        reason: rule.reason,
        example: rule.example,
      });
    }
  }

  // 5. FlexCheck Pronunciation Spotter (matches spoken words + relevant topic words)
  const spottedMap = new Map<string, PronunciationItem>();
  for (const w of words) {
    if (PRONUNCIATION_DICTIONARY[w]) {
      spottedMap.set(w, PRONUNCIATION_DICTIONARY[w]);
    }
  }
  // If user didn't use many dictionary words, also surface relevant pronunciation drills from prompt target vocabulary
  for (const tv of prompt.targetVocabulary) {
    const clean = tv.toLowerCase().trim();
    if (spottedMap.size >= 5) break;
    if (PRONUNCIATION_DICTIONARY[clean] && !spottedMap.has(clean)) {
      spottedMap.set(clean, PRONUNCIATION_DICTIONARY[clean]);
    }
  }
  // Guarantee at least 3 useful pronunciation drills for practice
  if (spottedMap.size < 3) {
    const fallbackKeys = ['environment', 'particularly', 'sustainable', 'comfortable', 'opportunity'];
    for (const k of fallbackKeys) {
      if (spottedMap.size >= 3) break;
      if (!spottedMap.has(k)) spottedMap.set(k, PRONUNCIATION_DICTIONARY[k]);
    }
  }
  const pronunciationSpotter = [...spottedMap.values()].slice(0, 6);

  // 6. Spoken Grammar Analysis
  let grammarAlerts = 0;
  for (const check of SPOKEN_GRAMMAR_CHECKS) {
    check.regex.lastIndex = 0;
    const matches = normalized.match(check.regex);
    if (matches && matches.length > 0) {
      grammarAlerts += matches.length;
      bumpError(check.key, matches.length);
    }
  }
  const complexMatches = normalized.match(COMPLEX_SPEAKING_STRUCTURES) ?? [];

  // 7. Compute 4 Official IELTS Speaking Criteria
  // ---- Fluency & Coherence (FC) ----
  let fcRaw = 5.2;
  const targetRatio = safeDuration / Math.max(30, prompt.targetSeconds);
  if (wordCount >= 110 && targetRatio >= 0.75) fcRaw += 1.2;
  else if (wordCount >= 70) fcRaw += 0.8;
  else if (wordCount >= 40) fcRaw += 0.3;
  else fcRaw -= 0.7;

  if (paceRating === 'ideal') fcRaw += 1.0;
  else if (wpm >= 95 && wpm <= 180) fcRaw += 0.3;
  else fcRaw -= 0.5;

  if (fillerRatePerMin <= 1.5) fcRaw += 0.9;
  else if (fillerRatePerMin <= 3.5) fcRaw += 0.3;
  else fcRaw -= Math.min(1.6, (fillerRatePerMin - 3.5) * 0.25);

  if (discourseHits.length >= 4) fcRaw += 0.6;
  else if (discourseHits.length >= 2) fcRaw += 0.3;

  fcRaw -= Math.min(1.0, estimatedPauses * 0.2);
  const fluencyBand = clampBand(fcRaw, 4.0, 9.0);

  // ---- Lexical Resource (LR) ----
  let lrRaw = 5.0;
  if (academicHits.length >= 9) lrRaw += 1.6;
  else if (academicHits.length >= 5) lrRaw += 1.1;
  else if (academicHits.length >= 2) lrRaw += 0.6;

  if (idiomaticHits.length >= 3) lrRaw += 1.1;
  else if (idiomaticHits.length >= 1) lrRaw += 0.65;

  if (lexicalDiversity >= 0.68) lrRaw += 0.9;
  else if (lexicalDiversity >= 0.58) lrRaw += 0.5;
  else if (lexicalDiversity < 0.45) lrRaw -= 0.4;

  lrRaw -= upgrades.length * 0.15;
  const lexicalBand = clampBand(lrRaw, 4.0, 9.0);

  // ---- Grammatical Range & Accuracy (GRA) ----
  let graRaw = 5.3;
  if (complexMatches.length >= 6) graRaw += 1.6;
  else if (complexMatches.length >= 3) graRaw += 1.0;
  else if (complexMatches.length >= 1) graRaw += 0.5;

  const sentences = normalized.split(/[.!?]+/).filter((s) => s.trim().length > 0);
  const avgClauseLen = wordCount / Math.max(1, sentences.length);
  if (avgClauseLen >= 13 && avgClauseLen <= 28) graRaw += 0.7;
  else if (avgClauseLen >= 9) graRaw += 0.3;

  if (grammarAlerts === 0 && wordCount >= 60) graRaw += 0.7;
  else graRaw -= Math.min(2.0, grammarAlerts * 0.5);

  const grammarBand = clampBand(graRaw, 4.0, 9.0);

  // ---- Pronunciation (PR) ----
  // In offline mode, estimates prosodic & articulatory readiness from pace steadiness, chunking, and multi-syllabic stress vocabulary
  const multisyllabicWords = words.filter((w) => w.length >= 8).length;
  let prRaw = 5.6;
  if (paceRating === 'ideal') prRaw += 1.1;
  else prRaw += 0.2;

  if (fillerRatePerMin <= 2.0 && stutters === 0) prRaw += 0.7;
  else prRaw -= Math.min(0.8, fillerRatePerMin * 0.12);

  if (multisyllabicWords >= 10) prRaw += 0.8;
  else if (multisyllabicWords >= 5) prRaw += 0.5;

  if (wordCount < 45) prRaw -= 0.6;
  const pronunciationBand = clampBand(prRaw, 4.5, 8.5);

  const overallBand = averageIeltsBands([
    fluencyBand,
    lexicalBand,
    grammarBand,
    pronunciationBand,
  ]);

  const strengths: string[] = [];
  if (paceRating === 'ideal') {
    strengths.push(`Natural IELTS speaking pace at ${wpm} WPM (sweet spot: 115–160 WPM).`);
  }
  if (fillerTotal === 0 && wordCount >= 40) {
    strengths.push('Zero filler words detected — crisp, confident delivery.');
  }
  if (idiomaticHits.length > 0) {
    strengths.push(
      `Natural idiomatic phrasing spotted: "${idiomaticHits.slice(0, 3).join('", "')}".`
    );
  }
  if (academicHits.length >= 5) {
    strengths.push(
      `Rich topic vocabulary (${academicHits.length} Band 7.5+ terms including "${academicHits.slice(0, 3).join('", "')}").`
    );
  }
  if (strengths.length === 0) {
    strengths.push('Good start speaking aloud — re-record right away after reviewing the action steps below.');
  }

  const actionPlan: string[] = [];
  if (paceRating === 'too_slow') {
    actionPlan.push(`Increase flow slightly from ${wpm} WPM toward 125–150 WPM by rehearsing idea chunks.`);
  } else if (paceRating === 'too_fast') {
    actionPlan.push(`Slow down slightly from ${wpm} WPM and pause deliberately between thought groups for clarity.`);
  }
  if (fillerTotal >= 2) {
    actionPlan.push(
      `Replace fillers (${fillerBreakdown.slice(0, 2).map((f) => `"${f.word}" ×${f.count}`).join(', ')}) with brief silent pauses or signposts ("What strikes me is...").`
    );
  }
  if (idiomaticHits.length === 0) {
    actionPlan.push('Weave in 1–2 natural spoken expressions ("in the long run", "a double-edged sword", "to be honest").');
  }
  if (pronunciationSpotter.length > 0) {
    actionPlan.push(
      `Shadow UK/US pronunciation for "${pronunciationSpotter[0].word}" (${pronunciationSpotter[0].syllableStress}) and "${pronunciationSpotter[1]?.word ?? pronunciationSpotter[0].word}".`
    );
  }
  if (wordCount < 75 && prompt.mode !== 'part1') {
    actionPlan.push('Extend answers with a specific example and a brief reflection ("Looking back...", "In the long run...").');
  }

  return {
    overallBand,
    cefr: bandToCEFR(overallBand),
    wordCount,
    durationSeconds: safeDuration,
    wpm,
    paceRating,
    fillerTotal,
    fillerRatePerMin,
    fillerBreakdown,
    estimatedPauses,
    lexicalDiversity,
    idiomaticHits,
    academicHits: academicHits.slice(0, 12),
    criteria: {
      fluency: {
        key: 'fluency',
        label: 'Fluency & Coherence',
        shortLabel: 'FC',
        band: fluencyBand,
        summary: `${wpm} WPM · ${fillerTotal} filler${fillerTotal === 1 ? '' : 's'} · ${discourseHits.length} signposts.`,
        tips:
          fillerTotal > 2
            ? ['Swap filler habits for 0.5-second silent breaths before starting a new idea.']
            : ['Keep extending ideas using PEEL: Point → Explain → Example → Link back.'],
      },
      lexical: {
        key: 'lexical',
        label: 'Lexical Resource',
        shortLabel: 'LR',
        band: lexicalBand,
        summary: `${academicHits.length} Band 7.5+ words · ${idiomaticHits.length} idiomatic phrase${idiomaticHits.length === 1 ? '' : 's'}.`,
        tips: [
          `Try incorporating target prompt collocations: ${prompt.targetVocabulary.slice(0, 3).join(', ')}.`,
        ],
      },
      grammar: {
        key: 'grammar',
        label: 'Grammatical Range & Accuracy',
        shortLabel: 'GRA',
        band: grammarBand,
        summary: `${complexMatches.length} complex clause markers · ${grammarAlerts} spoken slip${grammarAlerts === 1 ? '' : 's'}.`,
        tips:
          complexMatches.length < 3
            ? ['Combine past narrative, present impact, and hypothetical conditionals ("If cities invested...").']
            : ['Strong clause range — watch verb tense consistency during rapid transitions.'],
      },
      pronunciation: {
        key: 'pronunciation',
        label: 'Pronunciation & Prosody',
        shortLabel: 'PR',
        band: pronunciationBand,
        summary: `Estimated from pacing, stress-word range (${multisyllabicWords} long words), & phrasing. Tap words below for UK/US audio.`,
        tips: [
          'Practice word stress on spotted multi-syllabic terms and emphasize key content words in each sentence.',
        ],
      },
    },
    pronunciationSpotter,
    upgrades: upgrades.slice(0, 5),
    strengths: strengths.slice(0, 4),
    actionPlan: actionPlan.slice(0, 4),
    errorCategoryCounts,
    source: 'offline',
  };
}
