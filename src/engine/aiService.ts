import {
  AIProvider,
  SpeakingEvaluation,
  SpeakingPrompt,
  WritingEvaluation,
  WritingPrompt,
} from '../types/ielts';
import { averageIeltsBands, bandToCEFR, clampBand } from './bandMath';
import { evaluateSpeakingOffline } from './speakingAnalyzer';
import { evaluateWritingOffline } from './writingAnalyzer';

interface CloudWritingEnhancement {
  criteriaBands?: {
    task?: number;
    coherence?: number;
    lexical?: number;
    grammar?: number;
  };
  criteriaSummaries?: {
    task?: string;
    coherence?: string;
    lexical?: string;
    grammar?: string;
  };
  strengths?: string[];
  nextRevisionFocus?: string[];
  extraUpgrades?: Array<{
    original: string;
    upgrade: string;
    reason: string;
    example: string;
  }>;
}

interface CloudSpeakingEnhancement {
  criteriaBands?: {
    fluency?: number;
    lexical?: number;
    grammar?: number;
    pronunciation?: number;
  };
  criteriaSummaries?: {
    fluency?: string;
    lexical?: string;
    grammar?: string;
    pronunciation?: string;
  };
  strengths?: string[];
  actionPlan?: string[];
}

function extractJsonBlock(raw: string): Record<string, unknown> | null {
  try {
    const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
    const candidate = fenced ? fenced[1] : raw;
    const firstBrace = candidate.indexOf('{');
    const lastBrace = candidate.lastIndexOf('}');
    if (firstBrace === -1 || lastBrace === -1) return null;
    return JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
  } catch {
    return null;
  }
}

async function callGeminiJSON(apiKey: string, promptText: string): Promise<Record<string, unknown> | null> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
    apiKey
  )}`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: promptText }] }],
      generationConfig: {
        temperature: 0.25,
        responseMimeType: 'application/json',
      },
    }),
  });
  if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  return extractJsonBlock(text);
}

async function callOpenAIJSON(apiKey: string, promptText: string): Promise<Record<string, unknown> | null> {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      temperature: 0.25,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content:
            'You are a senior certified IELTS examiner. Return strict valid JSON only matching the requested schema.',
        },
        { role: 'user', content: promptText },
      ],
    }),
  });
  if (!res.ok) throw new Error(`OpenAI HTTP ${res.status}`);
  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = data.choices?.[0]?.message?.content ?? '';
  return extractJsonBlock(text);
}

export async function evaluateWritingHybrid(
  text: string,
  prompt: WritingPrompt,
  provider: AIProvider,
  apiKey?: string | null
): Promise<{ evaluation: WritingEvaluation; fallbackReason?: string }> {
  // Always compute rich deterministic sentence heat-bars and exact character-offset annotations first
  const baseline = evaluateWritingOffline(text, prompt);

  if (provider === 'offline' || !apiKey || apiKey.trim().length < 10) {
    return { evaluation: baseline };
  }

  const examinerPrompt = `Evaluate this IELTS ${prompt.taskType} essay against official British Council / Cambridge IELTS descriptors.
Prompt: ${prompt.instruction}
Minimum words: ${prompt.minWords} (User wrote ${baseline.wordCount} words)
Essay:
"""
${text}
"""

Return ONLY valid JSON with keys:
{
  "criteriaBands": { "task": 4.0-9.0, "coherence": 4.0-9.0, "lexical": 4.0-9.0, "grammar": 4.0-9.0 },
  "criteriaSummaries": { "task": "1 concise sentence", "coherence": "1 concise sentence", "lexical": "1 concise sentence", "grammar": "1 concise sentence" },
  "strengths": ["up to 3 concrete examiner strengths"],
  "nextRevisionFocus": ["up to 3 concrete revision actions for the next draft"],
  "extraUpgrades": [{ "original": "phrase from essay", "upgrade": "Band 8.5 alternative", "reason": "why", "example": "short example sentence" }]
}`;

  try {
    const parsed = (provider === 'gemini'
      ? await callGeminiJSON(apiKey.trim(), examinerPrompt)
      : await callOpenAIJSON(apiKey.trim(), examinerPrompt)) as CloudWritingEnhancement | null;

    if (!parsed || !parsed.criteriaBands) {
      return {
        evaluation: baseline,
        fallbackReason: 'Cloud response could not be parsed; used on-device IELTS rubric engine.',
      };
    }

    const taskBand = clampBand(parsed.criteriaBands.task ?? baseline.criteria.task.band);
    const coherenceBand = clampBand(parsed.criteriaBands.coherence ?? baseline.criteria.coherence.band);
    const lexicalBand = clampBand(parsed.criteriaBands.lexical ?? baseline.criteria.lexical.band);
    const grammarBand = clampBand(parsed.criteriaBands.grammar ?? baseline.criteria.grammar.band);
    const overallBand = averageIeltsBands([taskBand, coherenceBand, lexicalBand, grammarBand]);

    const mergedUpgrades = [
      ...(parsed.extraUpgrades ?? []).slice(0, 3).map((u) => ({
        original: String(u.original ?? ''),
        upgrade: String(u.upgrade ?? ''),
        bandLevel: 'Band 8+' as const,
        reason: String(u.reason ?? 'Elevated academic precision'),
        example: String(u.example ?? ''),
      })),
      ...baseline.upgrades,
    ].slice(0, 6);

    return {
      evaluation: {
        ...baseline,
        overallBand,
        cefr: bandToCEFR(overallBand),
        criteria: {
          task: {
            ...baseline.criteria.task,
            band: taskBand,
            summary: parsed.criteriaSummaries?.task || baseline.criteria.task.summary,
          },
          coherence: {
            ...baseline.criteria.coherence,
            band: coherenceBand,
            summary: parsed.criteriaSummaries?.coherence || baseline.criteria.coherence.summary,
          },
          lexical: {
            ...baseline.criteria.lexical,
            band: lexicalBand,
            summary: parsed.criteriaSummaries?.lexical || baseline.criteria.lexical.summary,
          },
          grammar: {
            ...baseline.criteria.grammar,
            band: grammarBand,
            summary: parsed.criteriaSummaries?.grammar || baseline.criteria.grammar.summary,
          },
        },
        strengths:
          Array.isArray(parsed.strengths) && parsed.strengths.length > 0
            ? parsed.strengths.slice(0, 4).map(String)
            : baseline.strengths,
        nextRevisionFocus:
          Array.isArray(parsed.nextRevisionFocus) && parsed.nextRevisionFocus.length > 0
            ? parsed.nextRevisionFocus.slice(0, 4).map(String)
            : baseline.nextRevisionFocus,
        upgrades: mergedUpgrades,
        source: provider,
      },
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Network error';
    return {
      evaluation: baseline,
      fallbackReason: `Cloud AI unavailable (${message}) — graded seamlessly with On-Device IELTS Engine.`,
    };
  }
}

export async function evaluateSpeakingHybrid(
  transcript: string,
  durationSeconds: number,
  prompt: SpeakingPrompt,
  provider: AIProvider,
  apiKey?: string | null
): Promise<{ evaluation: SpeakingEvaluation; fallbackReason?: string }> {
  const baseline = evaluateSpeakingOffline(transcript, durationSeconds, prompt);

  if (provider === 'offline' || !apiKey || apiKey.trim().length < 10) {
    return { evaluation: baseline };
  }

  const examinerPrompt = `Evaluate this IELTS Speaking (${prompt.mode}) transcript against official British Council IELTS Speaking descriptors.
Prompt: ${prompt.question}
Telemetry: ${baseline.wordCount} words in ${baseline.durationSeconds}s (${baseline.wpm} WPM), ${baseline.fillerTotal} fillers detected.
Transcript:
"""
${transcript}
"""

Return ONLY valid JSON with keys:
{
  "criteriaBands": { "fluency": 4.0-9.0, "lexical": 4.0-9.0, "grammar": 4.0-9.0, "pronunciation": 4.0-9.0 },
  "criteriaSummaries": { "fluency": "1 sentence", "lexical": "1 sentence", "grammar": "1 sentence", "pronunciation": "1 sentence" },
  "strengths": ["up to 3 strengths"],
  "actionPlan": ["up to 3 actionable speaking coaching tips"]
}`;

  try {
    const parsed = (provider === 'gemini'
      ? await callGeminiJSON(apiKey.trim(), examinerPrompt)
      : await callOpenAIJSON(apiKey.trim(), examinerPrompt)) as CloudSpeakingEnhancement | null;

    if (!parsed || !parsed.criteriaBands) {
      return {
        evaluation: baseline,
        fallbackReason: 'Cloud response could not be parsed; used on-device IELTS rubric engine.',
      };
    }

    const fluencyBand = clampBand(parsed.criteriaBands.fluency ?? baseline.criteria.fluency.band);
    const lexicalBand = clampBand(parsed.criteriaBands.lexical ?? baseline.criteria.lexical.band);
    const grammarBand = clampBand(parsed.criteriaBands.grammar ?? baseline.criteria.grammar.band);
    const pronunciationBand = clampBand(
      parsed.criteriaBands.pronunciation ?? baseline.criteria.pronunciation.band
    );
    const overallBand = averageIeltsBands([
      fluencyBand,
      lexicalBand,
      grammarBand,
      pronunciationBand,
    ]);

    return {
      evaluation: {
        ...baseline,
        overallBand,
        cefr: bandToCEFR(overallBand),
        criteria: {
          fluency: {
            ...baseline.criteria.fluency,
            band: fluencyBand,
            summary: parsed.criteriaSummaries?.fluency || baseline.criteria.fluency.summary,
          },
          lexical: {
            ...baseline.criteria.lexical,
            band: lexicalBand,
            summary: parsed.criteriaSummaries?.lexical || baseline.criteria.lexical.summary,
          },
          grammar: {
            ...baseline.criteria.grammar,
            band: grammarBand,
            summary: parsed.criteriaSummaries?.grammar || baseline.criteria.grammar.summary,
          },
          pronunciation: {
            ...baseline.criteria.pronunciation,
            band: pronunciationBand,
            summary: parsed.criteriaSummaries?.pronunciation || baseline.criteria.pronunciation.summary,
          },
        },
        strengths:
          Array.isArray(parsed.strengths) && parsed.strengths.length > 0
            ? parsed.strengths.slice(0, 4).map(String)
            : baseline.strengths,
        actionPlan:
          Array.isArray(parsed.actionPlan) && parsed.actionPlan.length > 0
            ? parsed.actionPlan.slice(0, 4).map(String)
            : baseline.actionPlan,
        source: provider,
      },
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Network error';
    return {
      evaluation: baseline,
      fallbackReason: `Cloud AI unavailable (${message}) — graded seamlessly with On-Device IELTS Engine.`,
    };
  }
}
