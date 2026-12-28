/**
 * ============================================================================
 * SECTION: GEMINI AI RECOMMENDATIONS SERVICE
 * FILE:    server/services/suggestionsService.ts
 * PURPOSE: Calls @google/genai Interactions API with fast `gemini-3.5-flash-lite` (~2.5s) and returns structured JSON meal ideas.
 * API/ENV: GEMINI_API_KEY (server-side only via @google/genai)
 * EDIT:    Adjust `model`, `system_instruction`, or max returned suggestions count in this file.
 * ============================================================================
 */
import { GoogleGenAI } from '@google/genai';
import { env } from '../config/env.ts';

export interface SuggestionItem {
  title: string;
  reason: string;
  searchTerm: string;
}

function isRetryableError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  return /UNAVAILABLE|DEADLINE_EXCEEDED|INTERNAL|503|502|500|ETIMEDOUT|ECONNRESET/i.test(raw);
}

function formatUpstreamError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : 'Recommendation service error.';
  if (/API_KEY_INVALID|PERMISSION_DENIED|403|401/i.test(raw)) {
    return {
      status: 502,
      message: 'GEMINI_API_KEY appears invalid or unauthorized. Please verify the key in your server environment variables (Render Environment / .env / Settings > Secrets).',
    };
  }
  if (/RESOURCE_EXHAUSTED|429/i.test(raw)) {
    return {
      status: 429,
      message: 'AI suggestions are temporarily rate-limited. Please wait a moment and retry.',
    };
  }
  if (/NOT_FOUND|404/i.test(raw)) {
    return {
      status: 502,
      message: 'The configured AI model is unavailable right now. Please try again shortly.',
    };
  }
  return { status: 502, message: 'AI recommendation service is temporarily unavailable. Please try again.' };
}

function parseSuggestions(raw: string): SuggestionItem[] {
  const cleaned = raw
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  if (!cleaned) return [];
  try {
    const parsed = JSON.parse(cleaned) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is SuggestionItem =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof (item as SuggestionItem).title === 'string' &&
          typeof (item as SuggestionItem).reason === 'string' &&
          typeof (item as SuggestionItem).searchTerm === 'string',
      )
      .slice(0, 3);
  } catch {
    return [];
  }
}

export async function getHealthyEatingSuggestions(input: {
  goal?: unknown;
  catalog?: unknown;
}): Promise<{ ok: boolean; status: number; suggestions?: SuggestionItem[]; error?: string }> {
  const apiKey = env.geminiApiKey;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return {
      ok: false,
      status: 503,
      error:
        'AI Healthy Eating Recommendations require GEMINI_API_KEY to be configured on the backend server (Render Environment / .env / Settings > Secrets).',
    };
  }

  if (input.goal !== undefined && typeof input.goal !== 'string') {
    return { ok: false, status: 400, error: 'Invalid goal parameter.' };
  }
  if (input.catalog !== undefined && !Array.isArray(input.catalog)) {
    return { ok: false, status: 400, error: 'Invalid catalog parameter.' };
  }

  const goal = typeof input.goal === 'string' && input.goal.trim()
    ? input.goal.trim().slice(0, 200)
    : 'healthy family meals';
  const catalog = Array.isArray(input.catalog)
    ? input.catalog
        .filter((item): item is string => typeof item === 'string')
        .map((item) => item.trim().slice(0, 100))
        .filter(Boolean)
        .slice(0, 25)
        .join(', ')
    : '';

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const maxAttempts = 2;
  let lastErr: unknown = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        system_instruction:
          'You are a nutrition-minded grocery recommender for Fam2Home, a direct farm-to-home produce store. Recommend 3 practical healthy eating ideas matching ONLY the provided catalog. Keep each title under 6 words and each reason under 18 words.',
        input: `Customer goal: "${goal}". Available farm produce: ${catalog || 'none listed'}. Return 3 concise suggestions whose searchTerm matches an item from the catalog.`,
        generation_config: {
          thinking_level: 'minimal',
        },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                reason: { type: 'string' },
                searchTerm: { type: 'string' },
              },
              required: ['title', 'reason', 'searchTerm'],
            },
          },
        },
      });

      const raw = interaction.output_text ?? '[]';
      const suggestions = parseSuggestions(raw);
      return { ok: true, status: 200, suggestions };
    } catch (err) {
      lastErr = err;
      if (attempt < maxAttempts && isRetryableError(err)) {
        await new Promise((resolve) => setTimeout(resolve, 600));
        continue;
      }
      break;
    }
  }

  const mapped = formatUpstreamError(lastErr);
  return { ok: false, status: mapped.status, error: mapped.message };
}
