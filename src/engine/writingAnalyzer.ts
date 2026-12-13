import {
  ACADEMIC_WORDS,
  COHESIVE_DEVICES,
  COMMON_MISSPELLINGS,
  WEAK_PHRASE_UPGRADES,
} from '../data/linguistics';
import {
  SentenceEvaluation,
  SentenceQuality,
  VocabularyUpgrade,
  WritingAnnotation,
  WritingDraft,
  WritingEvaluation,
  WritingPrompt,
} from '../types/ielts';
import { averageIeltsBands, bandToCEFR, clampBand } from './bandMath';

const STOP_WORDS = new Set([
  'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'i', 'it', 'for', 'not',
  'on', 'with', 'he', 'as', 'you', 'do', 'at', 'this', 'but', 'his', 'by', 'from',
  'they', 'we', 'say', 'her', 'she', 'or', 'an', 'will', 'my', 'one', 'all', 'would',
  'there', 'their', 'what', 'so', 'up', 'out', 'if', 'about', 'who', 'get', 'which',
  'go', 'me', 'when', 'make', 'can', 'like', 'time', 'no', 'just', 'him', 'know',
  'take', 'into', 'year', 'your', 'some', 'could', 'them', 'see', 'other', 'than',
  'then', 'now', 'look', 'only', 'come', 'its', 'over', 'also', 'back', 'after',
  'use', 'two', 'how', 'our', 'work', 'first', 'well', 'way', 'even', 'new', 'want',
  'because', 'any', 'these', 'give', 'day', 'most', 'us', 'is', 'are', 'was', 'were',
  'been', 'being', 'has', 'had', 'does', 'did', 'more', 'very', 'much', 'many', 'such',
]);

interface GrammarPatternRule {
  regex: RegExp;
  ruleTitle: string;
  errorKey: string;
  hint: string;
  suggestion: (match: string) => string;
}

const GRAMMAR_RULES: GrammarPatternRule[] = [
  {
    regex: /\bdiscuss about\b/gi,
    ruleTitle: 'Preposition with "discuss"',
    errorKey: 'prepositions',
    hint: '"Discuss" is a transitive verb and does not take a preposition before its object.',
    suggestion: () => 'discuss',
  },
  {
    regex: /\bdespite of\b/gi,
    ruleTitle: 'Preposition with "despite"',
    errorKey: 'prepositions',
    hint: 'Use either "despite" alone or "in spite of" — never combine them.',
    suggestion: () => 'despite',
  },
  {
    regex: /\bin the other hand\b/gi,
    ruleTitle: 'Collocation preposition',
    errorKey: 'prepositions',
    hint: 'Check the fixed preposition used in this contrast discourse marker.',
    suggestion: () => 'on the other hand',
  },
  {
    regex: /\bdepend of\b/gi,
    ruleTitle: 'Verb + preposition collocation',
    errorKey: 'prepositions',
    hint: 'Which preposition pairs naturally with the verb "depend"?',
    suggestion: () => 'depend on',
  },
  {
    regex: /\b(informations|advices|equipments|evidences|knowledges|furnitures|homeworks)\b/gi,
    ruleTitle: 'Uncountable noun pluralization',
    errorKey: 'articles_nouns',
    hint: 'This noun is uncountable in standard English and should not take a plural "-s".',
    suggestion: (m) => m.slice(0, -1),
  },
  {
    regex: /\b(peoples|childrens)\b/gi,
    ruleTitle: 'Irregular plural form',
    errorKey: 'grammar_agreement',
    hint: 'This noun is already plural — check whether the trailing "-s" belongs.',
    suggestion: (m) => (m.toLowerCase() === 'childrens' ? 'children' : 'people'),
  },
  {
    regex: /\bmore (better|worse|easier|harder|cheaper|faster|bigger|smaller|higher|lower)\b/gi,
    ruleTitle: 'Double comparative',
    errorKey: 'grammar_agreement',
    hint: 'Avoid pairing "more" with an adjective that already carries a comparative form.',
    suggestion: (m) => m.replace(/^more\s+/i, ''),
  },
  {
    regex: /\b(should|must|can|could|would|may|might) to ([a-z]+)\b/gi,
    ruleTitle: 'Modal verb + bare infinitive',
    errorKey: 'grammar_agreement',
    hint: 'Modal verbs are followed directly by the base verb without "to".',
    suggestion: (m) => m.replace(/\s+to\s+/i, ' '),
  },
  {
    regex: /\bcan able to\b/gi,
    ruleTitle: 'Redundant modal phrasing',
    errorKey: 'grammar_agreement',
    hint: '"Can" and "be able to" express the same ability — choose one.',
    suggestion: () => 'can',
  },
  {
    regex: /\bthe reason is because\b/gi,
    ruleTitle: 'Redundant clause connector',
    errorKey: 'cohesion_style',
    hint: 'In academic style, avoid pairing "the reason" with "because".',
    suggestion: () => 'the reason is that',
  },
  {
    regex: /\b(everyone|everybody|someone|nobody|each student|each person) (are|were|have)\b/gi,
    ruleTitle: 'Subject–verb agreement',
    errorKey: 'grammar_agreement',
    hint: 'Indefinite pronouns like "everyone" or "each..." take a singular verb.',
    suggestion: (m) =>
      m
        .replace(/\bare\b/i, 'is')
        .replace(/\bwere\b/i, 'was')
        .replace(/\bhave\b/i, 'has'),
  },
  {
    regex: /\bthere is (many|several|numerous|various|two|three|four|five)\b/gi,
    ruleTitle: 'Existential agreement ("there is/are")',
    errorKey: 'grammar_agreement',
    hint: 'Match the verb after "there" with the plural quantifier that follows.',
    suggestion: (m) => m.replace(/\bis\b/i, 'are'),
  },
  {
    regex: /\ba (apple|aspect|approach|argument|economy|effect|effort|element|employee|energy|environment|example|idea|impact|important|increase|industry|internet|issue|obstacle|opportunity|option|overview|urban)\b/gi,
    ruleTitle: 'Indefinite article ("a" vs. "an")',
    errorKey: 'articles_nouns',
    hint: 'Check the vowel sound starting the next word and choose the matching indefinite article.',
    suggestion: (m) => m.replace(/^a\s+/i, 'an '),
  },
  {
    regex: /\b([a-z]{2,})\s+\1\b/gi,
    ruleTitle: 'Repeated adjacent word',
    errorKey: 'mechanics',
    hint: 'This word appears twice in a row — remove the duplicate.',
    suggestion: (m) => m.split(/\s+/)[0],
  },
  {
    regex: /(?:^|\s)i(?:\s|'m|'ve|'ll|'d)/g,
    ruleTitle: 'Capitalization of pronoun "I"',
    errorKey: 'mechanics',
    hint: 'The first-person pronoun "I" is always capitalized in English.',
    suggestion: (m) => m.replace('i', 'I'),
  },
];

const INFORMAL_CONTRACTIONS =
  /\b(don't|doesn't|didn't|can't|won't|wouldn't|shouldn't|couldn't|isn't|aren't|wasn't|weren't|haven't|hasn't|it's|that's|there's|they're|we're|you're|gonna|wanna|gotta|stuff|tons of)\b/gi;

const COMPLEX_GRAMMAR_MARKERS =
  /\b(although|though|whereas|while|despite|unless|provided that|whether|not only|nevertheless|furthermore|consequently|moreover|which|whose|whereby|having\s+[a-z]+ed|were\s+to|if\s+[^.,;]+\s+would)\b/gi;

function extractWords(text: string): string[] {
  return (text.toLowerCase().match(/[a-z]+(?:'[a-z]+)?|\d+(?:[.,]\d+)?%?/g) ?? []).filter(Boolean);
}

function splitSentencesWithOffsets(text: string): Array<{ text: string; start: number; end: number }> {
  const results: Array<{ text: string; start: number; end: number }> = [];
  const regex = /[^.!?\n]+(?:[.!?]+|$)/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    const raw = match[0];
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const leadingSpaces = raw.indexOf(trimmed);
    const start = match.index + leadingSpaces;
    const end = start + trimmed.length;
    results.push({ text: trimmed, start, end });
  }
  return results;
}

function deduplicateAnnotations(items: WritingAnnotation[]): WritingAnnotation[] {
  const sorted = [...items].sort((a, b) => a.start - b.start || (b.end - b.start) - (a.end - a.start));
  const kept: WritingAnnotation[] = [];
  for (const ann of sorted) {
    const overlaps = kept.some((k) => ann.start < k.end && ann.end > k.start);
    if (!overlaps) kept.push(ann);
  }
  return kept;
}

export function evaluateWritingOffline(
  text: string,
  prompt: WritingPrompt
): WritingEvaluation {
  const normalized = text.trim();
  const words = extractWords(normalized);
  const wordCount = words.length;
  const minWords = prompt.minWords;
  const meetsWordCount = wordCount >= minWords;

  const paragraphs = normalized
    .split(/\n\s*\n+/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);
  const paragraphCount = paragraphs.length;

  const rawSentences = splitSentencesWithOffsets(normalized);
  const sentenceCount = Math.max(1, rawSentences.length);
  const avgSentenceLength = wordCount > 0 ? Math.round((wordCount / sentenceCount) * 10) / 10 : 0;

  const uniqueWords = new Set(words);
  const lexicalDiversity = wordCount > 0 ? Math.round((uniqueWords.size / wordCount) * 100) / 100 : 0;

  const academicHits = new Set<string>();
  let academicTokenCount = 0;
  for (const w of words) {
    const base = w.replace(/(ing|ed|es|s|ly)$/, '');
    if (ACADEMIC_WORDS.has(w) || (base.length >= 4 && ACADEMIC_WORDS.has(base))) {
      academicHits.add(w);
      academicTokenCount += 1;
    }
  }
  const academicWordRatio = wordCount > 0 ? Math.round((academicTokenCount / wordCount) * 100) / 100 : 0;

  const lowerText = normalized.toLowerCase();
  const cohesiveHits = COHESIVE_DEVICES.filter((device) => {
    const escaped = device.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`\\b${escaped}\\b`, 'i').test(lowerText);
  });

  const annotations: WritingAnnotation[] = [];
  const errorCategoryCounts: Record<string, number> = {};
  const upgradesMap = new Map<string, VocabularyUpgrade>();
  let annSeq = 1;

  const bumpError = (key: string) => {
    errorCategoryCounts[key] = (errorCategoryCounts[key] ?? 0) + 1;
  };

  // 1. Grammar, Articles, Prepositions & Mechanics checks
  for (const rule of GRAMMAR_RULES) {
    rule.regex.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = rule.regex.exec(normalized)) !== null) {
      const matched = m[0];
      const trimStart = matched.length - matched.trimStart().length;
      const start = m.index + trimStart;
      const cleanMatch = matched.trim();
      annotations.push({
        id: `ann-${annSeq++}`,
        start,
        end: start + cleanMatch.length,
        matchedText: cleanMatch,
        category: 'grammar',
        severity: 'error',
        ruleTitle: rule.ruleTitle,
        hint: rule.hint,
        suggestion: rule.suggestion(cleanMatch),
      });
      bumpError(rule.errorKey);
    }
  }

  // 2. Common IELTS Misspellings
  const wordTokenRegex = /\b[A-Za-z]+\b/g;
  let wm: RegExpExecArray | null;
  while ((wm = wordTokenRegex.exec(normalized)) !== null) {
    const lower = wm[0].toLowerCase();
    const fix = COMMON_MISSPELLINGS[lower];
    if (fix) {
      annotations.push({
        id: `ann-${annSeq++}`,
        start: wm.index,
        end: wm.index + wm[0].length,
        matchedText: wm[0],
        category: 'spelling',
        severity: 'error',
        ruleTitle: 'IELTS Spelling Accuracy',
        hint: 'Double-check the spelling of this high-frequency IELTS word.',
        suggestion: wm[0][0] === wm[0][0].toUpperCase() ? fix[0].toUpperCase() + fix.slice(1) : fix,
      });
      bumpError('spelling');
    }
  }

  // 3. Informal Contractions & Register (Academic & Formal Letters)
  INFORMAL_CONTRACTIONS.lastIndex = 0;
  let cm: RegExpExecArray | null;
  while ((cm = INFORMAL_CONTRACTIONS.exec(normalized)) !== null) {
    const token = cm[0];
    const expansionMap: Record<string, string> = {
      "don't": 'do not',
      "doesn't": 'does not',
      "didn't": 'did not',
      "can't": 'cannot',
      "won't": 'will not',
      "wouldn't": 'would not',
      "shouldn't": 'should not',
      "couldn't": 'could not',
      "isn't": 'is not',
      "aren't": 'are not',
      "wasn't": 'was not',
      "weren't": 'were not',
      "haven't": 'have not',
      "hasn't": 'has not',
      "it's": 'it is',
      "that's": 'that is',
      "there's": 'there is',
      "they're": 'they are',
      "we're": 'we are',
      "you're": 'you are',
      gonna: 'going to',
      wanna: 'want to',
      gotta: 'need to',
      stuff: 'elements / materials',
      'tons of': 'a considerable volume of',
    };
    annotations.push({
      id: `ann-${annSeq++}`,
      start: cm.index,
      end: cm.index + token.length,
      matchedText: token,
      category: 'register',
      severity: 'suggestion',
      ruleTitle: 'Formal Register Check',
      hint: 'Avoid informal contractions or slang in IELTS Academic Writing and formal letters.',
      suggestion: expansionMap[token.toLowerCase()] ?? 'use formal full wording',
    });
    bumpError('informal_register');
  }

  // 4. Weak / Generic Phrase Band 8+ Upgrades
  for (const rule of WEAK_PHRASE_UPGRADES) {
    rule.pattern.lastIndex = 0;
    let pm: RegExpExecArray | null;
    while ((pm = rule.pattern.exec(normalized)) !== null) {
      annotations.push({
        id: `ann-${annSeq++}`,
        start: pm.index,
        end: pm.index + pm[0].length,
        matchedText: pm[0],
        category: 'vocabulary',
        severity: 'suggestion',
        ruleTitle: `Band Upgrade (${rule.bandLevel})`,
        hint: rule.reason,
        suggestion: rule.upgrade,
      });
      if (!upgradesMap.has(rule.label)) {
        upgradesMap.set(rule.label, {
          original: pm[0],
          upgrade: rule.upgrade,
          bandLevel: rule.bandLevel,
          reason: rule.reason,
          example: rule.example,
        });
      }
      bumpError('lexical_precision');
    }
  }

  // 5. Exclamation mark check in formal writing
  const exclRegex = /!/g;
  let exm: RegExpExecArray | null;
  while ((exm = exclRegex.exec(normalized)) !== null) {
    annotations.push({
      id: `ann-${annSeq++}`,
      start: exm.index,
      end: exm.index + 1,
      matchedText: '!',
      category: 'register',
      severity: 'suggestion',
      ruleTitle: 'Academic Punctuation Tone',
      hint: 'Exclamation marks sound overly emotional in formal IELTS writing.',
      suggestion: '.',
    });
    bumpError('informal_register');
  }

  // 6. Content word over-repetition check (words >= 5 chars repeated 5+ times)
  const contentCounts = new Map<string, number>();
  for (const w of words) {
    if (w.length >= 5 && !STOP_WORDS.has(w)) {
      contentCounts.set(w, (contentCounts.get(w) ?? 0) + 1);
    }
  }
  const overusedWords = [...contentCounts.entries()]
    .filter(([, c]) => c >= 6)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);

  const cleanAnnotations = deduplicateAnnotations(annotations);

  // 7. Sentence-level Cambridge Write & Improve Heat Evaluation
  const sentences: SentenceEvaluation[] = rawSentences.map((s, idx) => {
    const sWords = extractWords(s.text);
    const sAnns = cleanAnnotations.filter((a) => a.start >= s.start && a.end <= s.end);
    const errorCount = sAnns.filter((a) => a.severity === 'error').length;
    const suggestionCount = sAnns.filter((a) => a.severity === 'suggestion').length;
    const isRunOn = sWords.length > 42;
    const isTooShort = sWords.length < 5 && !/^dear\b|^yours\b/i.test(s.text);

    let quality: SentenceQuality = 'strong';
    let note = 'Clear, well-formed sentence with solid academic flow.';

    if (errorCount > 0 || isRunOn) {
      quality = 'attention';
      note =
        errorCount > 0
          ? `${errorCount} accuracy issue${errorCount > 1 ? 's' : ''} detected — tap highlighted text to revise.`
          : 'Very long sentence (42+ words). Consider splitting into two crisp clauses for clarity.';
      if (isRunOn) bumpError('sentence_control');
    } else if (suggestionCount > 0 || isTooShort) {
      quality = 'improve';
      note =
        suggestionCount > 0
          ? 'Readable, with opportunities to elevate register or vocabulary to Band 8+.'
          : 'Short sentence — consider combining with a subordinating clause for Grammatical Range.';
    } else if (sWords.length >= 14 && COMPLEX_GRAMMAR_MARKERS.test(s.text)) {
      note = 'Strong complex structure that boosts Grammatical Range & Accuracy.';
    }

    return {
      index: idx,
      text: s.text,
      start: s.start,
      end: s.end,
      quality,
      issueCount: sAnns.length + (isRunOn ? 1 : 0),
      note,
    };
  });

  // 8. Calculate 4 Official IELTS Criteria Scores
  // ---- A. Task Achievement / Task Response ----
  let taskRaw = 5.0;
  const wordRatio = wordCount / minWords;
  if (wordRatio >= 1.1) taskRaw += 1.6;
  else if (wordRatio >= 1.0) taskRaw += 1.3;
  else if (wordRatio >= 0.85) taskRaw += 0.6;
  else if (wordRatio >= 0.65) taskRaw += 0.1;
  else taskRaw -= 0.8;

  if (paragraphCount >= 4) taskRaw += 0.9;
  else if (paragraphCount === 3) taskRaw += 0.5;
  else if (paragraphCount <= 1) taskRaw -= 0.7;

  // Task-specific structural requirements
  let taskSpecificStrength = '';
  let taskSpecificTip = '';
  if (prompt.taskType === 'academic_task1') {
    const hasOverview = /\b(overall|in summary|in general|to summarize|generally speaking|notably)\b/i.test(normalized);
    const hasNumbers = /\d+%|\b\d{4}\b|\b(percent|percentage|third|half|double|triple|sevenfold|fivefold)\b/i.test(normalized);
    if (hasOverview) {
      taskRaw += 0.7;
      taskSpecificStrength = 'Includes a clear Overview summarizing key trends (vital for Band 7+ Task Achievement).';
    } else {
      taskRaw -= 0.6;
      taskSpecificTip = 'Add a dedicated Overview paragraph ("Overall, ...") highlighting the biggest trend without listing raw numbers.';
      bumpError('task_overview');
    }
    if (hasNumbers) taskRaw += 0.4;
    else taskSpecificTip = taskSpecificTip || 'Support your trend descriptions with specific figures and comparisons from the chart.';
  } else if (prompt.taskType === 'general_task1') {
    const hasSalutation = /^dear\s+/i.test(normalized);
    const hasSignOff = /\b(yours faithfully|yours sincerely|kind regards|best regards)\b/i.test(normalized);
    if (hasSalutation && hasSignOff) {
      taskRaw += 0.8;
      taskSpecificStrength = 'Uses authentic formal letter opening and closing conventions.';
    } else {
      taskRaw -= 0.5;
      taskSpecificTip = 'Include both a formal salutation ("Dear Sir or Madam,") and matching sign-off ("Yours faithfully,").';
    }
  } else {
    const hasStance = /\b(i (strongly |largely |firmly )?(agree|disagree|believe|contend)|outweigh|in conclusion|ultimately|on balance|from my perspective)\b/i.test(normalized);
    const hasConcession = /\b(although|while|admittedly|granted|despite|on the other hand|however|critics)\b/i.test(normalized);
    if (hasStance) taskRaw += 0.6;
    else taskSpecificTip = 'State your position explicitly in both the introduction and conclusion.';
    if (hasConcession) {
      taskRaw += 0.5;
      taskSpecificStrength = 'Balances argument with counter-perspective concession for strong Task Response.';
    } else {
      taskSpecificTip = taskSpecificTip || 'Acknowledge an opposing view briefly before rebutting it to elevate Task Response.';
    }
  }

  // Prompt relevance check
  const promptKeywords = extractWords(prompt.instruction).filter((w) => w.length >= 5 && !STOP_WORDS.has(w));
  const matchedPromptKeywords = new Set(promptKeywords.filter((kw) => lowerText.includes(kw.slice(0, 5))));
  if (matchedPromptKeywords.size >= 4) taskRaw += 0.3;

  const taskBand = clampBand(taskRaw, 4.0, 9.0);

  // ---- B. Coherence & Cohesion ----
  let ccRaw = 5.2;
  if (paragraphCount >= 4) ccRaw += 1.0;
  else if (paragraphCount === 3) ccRaw += 0.6;
  else if (paragraphCount <= 1) ccRaw -= 0.9;

  if (cohesiveHits.length >= 7) ccRaw += 1.3;
  else if (cohesiveHits.length >= 4) ccRaw += 0.9;
  else if (cohesiveHits.length >= 2) ccRaw += 0.4;
  else ccRaw -= 0.4;

  if (avgSentenceLength >= 15 && avgSentenceLength <= 26) ccRaw += 0.6;
  else if (avgSentenceLength >= 12 && avgSentenceLength <= 30) ccRaw += 0.3;
  else ccRaw -= 0.3;

  const runOnCount = sentences.filter((s) => extractWords(s.text).length > 42).length;
  ccRaw -= runOnCount * 0.35;
  if (meetsWordCount) ccRaw += 0.3;

  const coherenceBand = clampBand(ccRaw, 4.0, 9.0);

  // ---- C. Lexical Resource ----
  let lrRaw = 5.0;
  if (academicWordRatio >= 0.16) lrRaw += 1.9;
  else if (academicWordRatio >= 0.11) lrRaw += 1.4;
  else if (academicWordRatio >= 0.07) lrRaw += 0.9;
  else if (academicWordRatio >= 0.04) lrRaw += 0.4;

  if (lexicalDiversity >= 0.62) lrRaw += 1.1;
  else if (lexicalDiversity >= 0.54) lrRaw += 0.7;
  else if (lexicalDiversity >= 0.46) lrRaw += 0.3;
  else lrRaw -= 0.3;

  const spellingErrors = errorCategoryCounts.spelling ?? 0;
  const registerErrors = errorCategoryCounts.informal_register ?? 0;
  const weakPhraseCount = errorCategoryCounts.lexical_precision ?? 0;

  lrRaw -= spellingErrors * 0.3;
  lrRaw -= registerErrors * 0.25;
  lrRaw -= weakPhraseCount * 0.2;
  lrRaw -= overusedWords.length * 0.2;
  if (academicHits.size >= 18) lrRaw += 0.6;
  else if (academicHits.size >= 10) lrRaw += 0.3;

  const lexicalBand = clampBand(lrRaw, 4.0, 9.0);

  // ---- D. Grammatical Range & Accuracy ----
  const complexMatches = normalized.match(COMPLEX_GRAMMAR_MARKERS) ?? [];
  const punctuationRange = (normalized.match(/[;:—–]/g) ?? []).length;
  const sentenceLengths = rawSentences.map((s) => extractWords(s.text).length);
  const lengthSpread =
    sentenceLengths.length > 1
      ? Math.max(...sentenceLengths) - Math.min(...sentenceLengths)
      : 0;

  const grammarErrorCount = cleanAnnotations.filter((a) => a.category === 'grammar').length;
  const errorsPer100 = wordCount > 0 ? (grammarErrorCount / wordCount) * 100 : 0;

  let graRaw = 5.4;
  if (complexMatches.length >= 8) graRaw += 1.4;
  else if (complexMatches.length >= 5) graRaw += 1.0;
  else if (complexMatches.length >= 2) graRaw += 0.5;

  if (punctuationRange >= 2) graRaw += 0.5;
  else if (punctuationRange >= 1) graRaw += 0.25;

  if (lengthSpread >= 10) graRaw += 0.6;
  else if (lengthSpread >= 6) graRaw += 0.3;

  if (errorsPer100 === 0 && wordCount >= 120) graRaw += 0.7;
  else if (errorsPer100 <= 1.2) graRaw += 0.2;
  else graRaw -= Math.min(2.2, errorsPer100 * 0.45);

  graRaw -= runOnCount * 0.3;

  const grammarBand = clampBand(graRaw, 4.0, 9.0);

  const overallBand = averageIeltsBands([taskBand, coherenceBand, lexicalBand, grammarBand]);

  // Strengths & Next Revision Focus
  const strengths: string[] = [];
  if (meetsWordCount) {
    strengths.push(`Comfortably meets the ${minWords}-word IELTS minimum (${wordCount} words).`);
  }
  if (taskSpecificStrength) strengths.push(taskSpecificStrength);
  if (academicHits.size >= 10) {
    strengths.push(
      `Strong academic vocabulary range (${academicHits.size} AWL/C1+ terms such as "${[...academicHits].slice(0, 3).join('", "')}").`
    );
  }
  if (cohesiveHits.length >= 5) {
    strengths.push(`Effective discourse markers (${cohesiveHits.slice(0, 4).join(', ')}).`);
  }
  if (grammarErrorCount === 0 && wordCount >= 120) {
    strengths.push('Clean sentence-level grammar with zero common article/agreement slips detected.');
  }
  if (strengths.length === 0) {
    strengths.push('Clear initial draft — use the highlighted spans below to level up step by step.');
  }

  const nextRevisionFocus: string[] = [];
  if (!meetsWordCount) {
    nextRevisionFocus.push(
      `Expand by at least ${minWords - wordCount} words to avoid an automatic IELTS under-length penalty.`
    );
  }
  if (taskSpecificTip) nextRevisionFocus.push(taskSpecificTip);
  if (grammarErrorCount > 0) {
    nextRevisionFocus.push(
      `Fix ${grammarErrorCount} flagged grammar/mechanics span${grammarErrorCount > 1 ? 's' : ''} (tap orange/red highlights).`
    );
  }
  if (registerErrors > 0) {
    nextRevisionFocus.push('Replace informal contractions or conversational expressions with formal academic wording.');
  }
  if (overusedWords.length > 0) {
    nextRevisionFocus.push(
      `Paraphrase repeated words: ${overusedWords.map(([w, c]) => `"${w}" (${c}×)`).join(', ')}.`
    );
  }
  if (academicWordRatio < 0.1) {
    nextRevisionFocus.push('Integrate 4–6 precise academic collocations (e.g., mitigate, disparity, substantial, foster).');
  }
  if (nextRevisionFocus.length === 0) {
    nextRevisionFocus.push('Compare your draft against the Band 8.5 model to refine nuance and subtle referencing.');
  }

  const taskLabel = prompt.taskType === 'task2' ? 'Task Response' : 'Task Achievement';
  const taskShort = prompt.taskType === 'task2' ? 'TR' : 'TA';

  return {
    overallBand,
    cefr: bandToCEFR(overallBand),
    wordCount,
    minWords,
    meetsWordCount,
    paragraphCount,
    sentenceCount,
    avgSentenceLength,
    academicWordRatio,
    lexicalDiversity,
    criteria: {
      task: {
        key: 'task',
        label: taskLabel,
        shortLabel: taskShort,
        band: taskBand,
        summary: meetsWordCount
          ? `${wordCount} words across ${paragraphCount} paragraph${paragraphCount === 1 ? '' : 's'} addressing the prompt.`
          : `Under the ${minWords}-word minimum (${wordCount} words), which caps Task score.`,
        tips: taskSpecificTip ? [taskSpecificTip] : ['Maintain clear topic sentences tied directly to the prompt.'],
      },
      coherence: {
        key: 'coherence',
        label: 'Coherence & Cohesion',
        shortLabel: 'CC',
        band: coherenceBand,
        summary: `${cohesiveHits.length} distinct cohesive devices detected; avg ${avgSentenceLength} words/sentence.`,
        tips:
          paragraphCount < 4
            ? ['Organize into 4 clear paragraphs (Introduction, 2 Body/Detail paragraphs, Conclusion/Overview).']
            : ['Link ideas using referencing ("this shift", "such measures") alongside formal connectors.'],
      },
      lexical: {
        key: 'lexical',
        label: 'Lexical Resource',
        shortLabel: 'LR',
        band: lexicalBand,
        summary: `${Math.round(academicWordRatio * 100)}% academic vocabulary density · ${Math.round(lexicalDiversity * 100)}% lexical variety.`,
        tips:
          upgradesMap.size > 0
            ? [`Upgrade generic expressions like "${[...upgradesMap.values()][0].original}" for Band 8+ precision.`]
            : ['Keep building natural verb-noun collocations ("curtail emissions", "bridge disparities").'],
      },
      grammar: {
        key: 'grammar',
        label: 'Grammatical Range & Accuracy',
        shortLabel: 'GRA',
        band: grammarBand,
        summary: `${complexMatches.length} complex clause markers · ${grammarErrorCount} grammar alert${grammarErrorCount === 1 ? '' : 's'}.`,
        tips:
          complexMatches.length < 5
            ? ['Mix complex clauses (although, whereas, participle clauses, non-defining "which") with concise sentences.']
            : ['Good syntactic variety — verify articles and prepositions in every revision pass.'],
      },
    },
    sentences,
    annotations: cleanAnnotations,
    upgrades: [...upgradesMap.values()].slice(0, 6),
    strengths: strengths.slice(0, 4),
    nextRevisionFocus: nextRevisionFocus.slice(0, 4),
    errorCategoryCounts,
    source: 'offline',
  };
}

export interface DraftComparisonDelta {
  bandDelta: number;
  wordDelta: number;
  annotationDelta: number;
  academicPctDelta: number;
  summary: string;
}

export function compareWritingDrafts(
  previous: WritingDraft,
  current: WritingDraft
): DraftComparisonDelta {
  const bandDelta =
    Math.round((current.evaluation.overallBand - previous.evaluation.overallBand) * 10) / 10;
  const wordDelta = current.evaluation.wordCount - previous.evaluation.wordCount;
  const annotationDelta =
    current.evaluation.annotations.length - previous.evaluation.annotations.length;
  const academicPctDelta = Math.round(
    (current.evaluation.academicWordRatio - previous.evaluation.academicWordRatio) * 100
  );

  let summary = 'Draft revised — compare sentence heat-bars to verify remaining edits.';
  if (bandDelta > 0) {
    summary = `Great revision! Band score climbed by +${bandDelta.toFixed(1)} with ${
      annotationDelta <= 0 ? `${Math.abs(annotationDelta)} fewer flagged issues` : 'stronger development'
    }.`;
  } else if (annotationDelta < 0) {
    summary = `Cleaner accuracy (${Math.abs(annotationDelta)} fewer alerts). Push academic range or paragraph depth for the next +0.5 band.`;
  }

  return {
    bandDelta,
    wordDelta,
    annotationDelta,
    academicPctDelta,
    summary,
  };
}
