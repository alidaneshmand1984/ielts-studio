import { SPEAKING_PROMPTS, WRITING_PROMPTS } from '../data/prompts';
import {
  AppStateData,
  CriterionAverage,
  ErrorFrequencyItem,
  ProgressAnalytics,
  SpeakingAttempt,
  TrendPoint,
  WritingSession,
} from '../types/ielts';
import { averageIeltsBands, roundToIeltsBand } from './bandMath';
import { evaluateSpeakingOffline } from './speakingAnalyzer';
import { evaluateWritingOffline } from './writingAnalyzer';

const ERROR_METADATA: Record<
  string,
  { label: string; skill: 'speaking' | 'writing' | 'both'; advice: string }
> = {
  articles_nouns: {
    label: 'Articles & Uncountable Nouns',
    skill: 'both',
    advice:
      'Audit singular countable nouns for a/an/the, and keep uncountables (information, advice, equipment) singular.',
  },
  prepositions: {
    label: 'Preposition Collocations',
    skill: 'both',
    advice:
      'Memorize verb-preposition pairs together ("discuss [topic]", "depend on", "on the other hand", "despite").',
  },
  grammar_agreement: {
    label: 'Subject–Verb & Modal Grammar',
    skill: 'both',
    advice:
      'Watch singular indefinite subjects ("everyone is", "each policy has") and bare infinitives after modals.',
  },
  informal_register: {
    label: 'Informal Register & Contractions',
    skill: 'writing',
    advice:
      'Expand contractions ("don\'t" → "do not") and swap conversational modifiers for formal academic phrasing.',
  },
  lexical_precision: {
    label: 'Generic Vocabulary Upgrades',
    skill: 'both',
    advice:
      'Replace "very + basic adjective", "a lot of", and "things" with exact Band 8+ collocations.',
  },
  spelling: {
    label: 'IELTS High-Frequency Spelling',
    skill: 'writing',
    advice:
      'Keep a quick check for tricky double-letter words (environment, government, accommodation, necessary).',
  },
  filler_words: {
    label: 'Spoken Filler Habits',
    skill: 'speaking',
    advice:
      'Replace "um / like / basically" with deliberate 0.5-second silent breaths or structured signposts.',
  },
  speaking_pace: {
    label: 'Speaking Pace Control',
    skill: 'speaking',
    advice:
      'Target 120–155 WPM — speak in natural thought chunks rather than racing or stopping mid-phrase.',
  },
  task_overview: {
    label: 'Task 1 Missing Overview',
    skill: 'writing',
    advice:
      'Always dedicate Paragraph 2 in Academic Task 1 to an "Overall, ..." synthesis of the biggest trends.',
  },
  sentence_control: {
    label: 'Over-Long Run-On Sentences',
    skill: 'writing',
    advice:
      'Aim for 16–25 words per sentence on average; split 40+ word sentences to prevent clarity drops.',
  },
  mechanics: {
    label: 'Proofreading & Mechanics',
    skill: 'writing',
    advice: 'Reserve the final 2 minutes to catch duplicate words and pronoun capitalization.',
  },
};

function mean(nums: number[]): number {
  if (nums.length === 0) return 0;
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}

export function computeProgressAnalytics(state: AppStateData): ProgressAnalytics {
  const { speakingAttempts, writingSessions, profile } = state;

  // Use latest draft of each writing session for current performance, while preserving all drafts in trend
  const latestWritingEvals = writingSessions
    .map((s) => s.drafts[s.drafts.length - 1]?.evaluation)
    .filter(Boolean);

  const recentSpeaking = speakingAttempts.slice(-5);
  const recentWriting = latestWritingEvals.slice(-5);

  const speakingBand =
    recentSpeaking.length > 0
      ? averageIeltsBands(recentSpeaking.map((a) => a.evaluation.overallBand))
      : 0;

  const writingBand =
    recentWriting.length > 0
      ? averageIeltsBands(recentWriting.map((e) => e.overallBand))
      : 0;

  const overallBand = averageIeltsBands(
    [speakingBand, writingBand].filter((b) => b > 0)
  );

  // Build chronological band trajectory
  const trendRaw: TrendPoint[] = [];
  for (const a of speakingAttempts) {
    trendRaw.push({
      id: a.id,
      label: formatShortDate(a.createdAt),
      dateISO: a.createdAt,
      skill: 'speaking',
      band: a.evaluation.overallBand,
    });
  }
  for (const ws of writingSessions) {
    for (const draft of ws.drafts) {
      trendRaw.push({
        id: `${ws.id}-d${draft.draftNumber}`,
        label: formatShortDate(draft.createdAt),
        dateISO: draft.createdAt,
        skill: 'writing',
        band: draft.evaluation.overallBand,
      });
    }
  }
  trendRaw.sort((a, b) => a.dateISO.localeCompare(b.dateISO));
  const trend = trendRaw.slice(-14);

  // 8-axis IELTS criteria breakdown (4 Speaking + 4 Writing)
  const criteriaBreakdown: CriterionAverage[] = [
    {
      key: 'spk_fc',
      label: 'Speaking Fluency & Coherence',
      shortLabel: 'Spk FC',
      skill: 'speaking',
      average: roundToIeltsBand(
        mean(speakingAttempts.map((a) => a.evaluation.criteria.fluency.band))
      ),
    },
    {
      key: 'spk_lr',
      label: 'Speaking Lexical Resource',
      shortLabel: 'Spk LR',
      skill: 'speaking',
      average: roundToIeltsBand(
        mean(speakingAttempts.map((a) => a.evaluation.criteria.lexical.band))
      ),
    },
    {
      key: 'spk_gra',
      label: 'Speaking Grammar Range',
      shortLabel: 'Spk GRA',
      skill: 'speaking',
      average: roundToIeltsBand(
        mean(speakingAttempts.map((a) => a.evaluation.criteria.grammar.band))
      ),
    },
    {
      key: 'spk_pr',
      label: 'Speaking Pronunciation',
      shortLabel: 'Spk PR',
      skill: 'speaking',
      average: roundToIeltsBand(
        mean(speakingAttempts.map((a) => a.evaluation.criteria.pronunciation.band))
      ),
    },
    {
      key: 'wrt_task',
      label: 'Writing Task Response/Ach.',
      shortLabel: 'Wrt TR/TA',
      skill: 'writing',
      average: roundToIeltsBand(mean(latestWritingEvals.map((e) => e.criteria.task.band))),
    },
    {
      key: 'wrt_cc',
      label: 'Writing Coherence & Cohesion',
      shortLabel: 'Wrt CC',
      skill: 'writing',
      average: roundToIeltsBand(mean(latestWritingEvals.map((e) => e.criteria.coherence.band))),
    },
    {
      key: 'wrt_lr',
      label: 'Writing Lexical Resource',
      shortLabel: 'Wrt LR',
      skill: 'writing',
      average: roundToIeltsBand(mean(latestWritingEvals.map((e) => e.criteria.lexical.band))),
    },
    {
      key: 'wrt_gra',
      label: 'Writing Grammar Accuracy',
      shortLabel: 'Wrt GRA',
      skill: 'writing',
      average: roundToIeltsBand(mean(latestWritingEvals.map((e) => e.criteria.grammar.band))),
    },
  ];

  const activeCriteria = criteriaBreakdown.filter((c) => c.average > 0);
  const weakestCriterion =
    activeCriteria.length > 0
      ? [...activeCriteria].sort((a, b) => a.average - b.average)[0]
      : null;
  const strongestCriterion =
    activeCriteria.length > 0
      ? [...activeCriteria].sort((a, b) => b.average - a.average)[0]
      : null;

  // Aggregate recurring error log across all attempts & drafts
  const errorTotals: Record<string, number> = {};
  for (const a of speakingAttempts) {
    for (const [k, v] of Object.entries(a.evaluation.errorCategoryCounts)) {
      errorTotals[k] = (errorTotals[k] ?? 0) + v;
    }
  }
  for (const ws of writingSessions) {
    for (const d of ws.drafts) {
      for (const [k, v] of Object.entries(d.evaluation.errorCategoryCounts)) {
        errorTotals[k] = (errorTotals[k] ?? 0) + v;
      }
    }
  }

  const topErrors: ErrorFrequencyItem[] = Object.entries(errorTotals)
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([category, count]) => {
      const meta = ERROR_METADATA[category] ?? {
        label: category.replace(/_/g, ' '),
        skill: 'both' as const,
        advice: 'Review flagged examples and revise in your next practice draft.',
      };
      return {
        category,
        label: meta.label,
        count,
        skill: meta.skill,
        advice: meta.advice,
      };
    });

  const totalWordsWritten = writingSessions.reduce(
    (sum, s) => sum + s.drafts.reduce((ds, d) => ds + d.evaluation.wordCount, 0),
    0
  );

  const totalSpeakingMinutes = Math.round(
    speakingAttempts.reduce((sum, a) => sum + a.durationSeconds, 0) / 60
  );

  const totalSessions =
    speakingAttempts.length +
    writingSessions.reduce((sum, s) => sum + s.drafts.length, 0);

  const bandGapToTarget =
    overallBand > 0
      ? Math.max(0, Math.round((profile.targetBand - overallBand) * 10) / 10)
      : profile.targetBand;

  const readinessPercent =
    overallBand > 0
      ? Math.min(100, Math.max(12, Math.round((overallBand / profile.targetBand) * 100)))
      : 0;

  return {
    overallBand,
    speakingBand,
    writingBand,
    totalSessions,
    totalWordsWritten,
    totalSpeakingMinutes,
    bandGapToTarget,
    readinessPercent,
    trend,
    criteriaBreakdown,
    weakestCriterion,
    strongestCriterion,
    topErrors,
  };
}

function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Now';
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[d.getMonth()]} ${d.getDate()}`;
}

export function createSeededDemoState(now = new Date()): AppStateData {
  const daysAgo = (n: number) => {
    const d = new Date(now.getTime() - n * 24 * 60 * 60 * 1000);
    return d.toISOString();
  };
  const examDate = new Date(now.getTime() + 34 * 24 * 60 * 60 * 1000).toISOString();

  const spkPrompt1 = SPEAKING_PROMPTS[0];
  const spkPrompt2 = SPEAKING_PROMPTS[2];
  const wrtPrompt1 = WRITING_PROMPTS[0];
  const wrtPrompt2 = WRITING_PROMPTS[1];

  const spk1Text =
    'Um, I think public parks are very important in modern cities because, like, there is a lot of pollution and traffic nowadays. Basically, when people go to parks they can walk and feel more comfortable after work. Also, trees help the environment and kids can play safely.';
  const spk2Text =
    'I would like to talk about learning public speaking outside university, which really pushed me to step out of my comfort zone. At first, the learning curve felt steep and I rushed through presentations with awkward pauses. However, practicing sixty-second recordings every evening and getting constructive feedback from a colleague transformed my pacing and pronunciation. In the long run, mastering clear communication has proved worth its weight in gold across both my career and everyday conversations.';

  const wrt1Draft1Text =
    "Nowadays, a lot of companies let workers work from home. I think it's a very good development although there is many challenges for teams. First, people don't have to commute so they save time and stress. In the other hand, some workers feel lonely and discuss about communication problems with their manager. Despite of these issues, the enviroment also gets better because fewer cars drive into the city every morning. In conclusion, working remotely has more better benefits for everyone.";

  const wrt1Draft2Text =
    "In recent years, hybrid and remote working arrangements have reshaped traditional office culture across numerous industries worldwide. Although working from home can occasionally blur personal boundaries and weaken spontaneous collaboration, I would contend that its advantages substantially outweigh its drawbacks for both employees and wider society.\n\nFor workers, the most immediate benefit is eliminating exhausting daily commutes. Reclaiming one to two hours every weekday enables staff to invest in health, family life, and continuous skill development, markedly lowering chronic stress and workplace burnout. Furthermore, flexible schedules allow caregivers, parents, and professionals outside costly metropolitan hubs to access competitive careers without relocating. Admittedly, prolonged isolation can dampen team morale and slow mentorship; however, structured hybrid routines with two dedicated in-person workshop days per week effectively mitigate this risk while preserving flexibility.\n\nFrom a broader societal perspective, lower peak-hour traffic yields measurable environmental and economic gains. Fewer commuter vehicles directly curb urban carbon emissions, improve air quality, and ease pressure on public transport infrastructure. Moreover, distributing skilled workers across suburban and regional towns helps revitalize local businesses and soften acute urban housing disparities. Although downtown hospitality venues face an initial adjustment period, cities can repurpose underused office blocks into affordable housing and mixed-use community spaces.\n\nIn conclusion, while remote employment introduces manageable challenges for workplace cohesion and downtown retail, its lasting dividends for well-being, environmental sustainability, and regional equity clearly outweigh the disadvantages over the long term.";

  const wrt2Draft1Text =
    "The bar chart compares the proportion of national electricity generated from renewable sources in Germany, Spain, the UK, and Japan across 2010, 2018, and 2025.\n\nOverall, every nation recorded a substantial upward trend over the fifteen-year span, with all three European countries surpassing 50% by 2025 while Japan trailed consistently.\n\nIn 2010, Spain led clearly at 33%, roughly double Germany's 17%, whereas Japan and the UK began at modest baselines of 10% and 7%. By 2018, rapid clean-energy investment lifted the UK sharply to 33%, nearly matching Germany (35%) and approaching Spain (38%), while Japan progressed more gradually to 17%.\n\nBetween 2018 and 2025, Germany surged into first place at 58%, narrowly ahead of Spain at 56%, and the UK crossed 51%—more than seven times its 2010 figure. Although Japan nearly tripled its initial share to 29%, a noticeable disparity remained compared with Europe.";

  const speakingAttempts: SpeakingAttempt[] = [
    {
      id: 'seed-spk-1',
      promptId: spkPrompt1.id,
      promptTitle: spkPrompt1.title,
      mode: spkPrompt1.mode,
      createdAt: daysAgo(6),
      transcript: spk1Text,
      durationSeconds: 32,
      evaluation: evaluateSpeakingOffline(spk1Text, 32, spkPrompt1),
    },
    {
      id: 'seed-spk-2',
      promptId: spkPrompt2.id,
      promptTitle: spkPrompt2.title,
      mode: spkPrompt2.mode,
      createdAt: daysAgo(2),
      transcript: spk2Text,
      durationSeconds: 42,
      evaluation: evaluateSpeakingOffline(spk2Text, 42, spkPrompt2),
    },
  ];

  const writingSessions: WritingSession[] = [
    {
      id: 'seed-wrt-1',
      promptId: wrtPrompt1.id,
      promptTitle: wrtPrompt1.title,
      taskType: wrtPrompt1.taskType,
      createdAt: daysAgo(5),
      updatedAt: daysAgo(3),
      drafts: [
        {
          draftNumber: 1,
          createdAt: daysAgo(5),
          text: wrt1Draft1Text,
          durationSeconds: 1120,
          evaluation: evaluateWritingOffline(wrt1Draft1Text, wrtPrompt1),
        },
        {
          draftNumber: 2,
          createdAt: daysAgo(3),
          text: wrt1Draft2Text,
          durationSeconds: 940,
          evaluation: evaluateWritingOffline(wrt1Draft2Text, wrtPrompt1),
        },
      ],
    },
    {
      id: 'seed-wrt-2',
      promptId: wrtPrompt2.id,
      promptTitle: wrtPrompt2.title,
      taskType: wrtPrompt2.taskType,
      createdAt: daysAgo(1),
      updatedAt: daysAgo(1),
      drafts: [
        {
          draftNumber: 1,
          createdAt: daysAgo(1),
          text: wrt2Draft1Text,
          durationSeconds: 1080,
          evaluation: evaluateWritingOffline(wrt2Draft1Text, wrtPrompt2),
        },
      ],
    },
  ];

  return {
    profile: {
      name: 'IELTS Candidate',
      examType: 'academic',
      targetBand: 7.5,
      examDateISO: examDate,
      accent: 'en-GB',
      darkMode: false,
      selfDiscoveryHintMode: true,
      aiProvider: 'offline',
    },
    speakingAttempts,
    writingSessions,
    completedRoadmapDays: [1, 2, 3, 4, 5],
    bookmarkedWordIds: ['wotd-mitigate', 'wotd-pivotal'],
    streakDays: 5,
    lastPracticeDateISO: daysAgo(1),
  };
}
