import { HttpError } from '../middleware/errors.js';

/**
 * LLM client abstraction. Default: Google Gemini (free tier).
 * "mock" provider lets the whole app run with no API key.
 * To add another provider, implement complete({ system, user }) -> string.
 */

const TIMEOUT_MS = () => Number(process.env.LLM_TIMEOUT_MS) || 180_000;

const providers = {
  async gemini({ system, user }) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) throw new HttpError(500, 'GEMINI_API_KEY is not set. Add it to server/.env or use LLM_PROVIDER=mock');
    const model = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
    // Gemini 3+ models "think" before answering; "low" keeps code reviews fast.
    // Set GEMINI_THINKING_LEVEL=none to omit the setting (e.g. for older models).
    const thinkingLevel = (process.env.GEMINI_THINKING_LEVEL || 'low').toLowerCase();

    const buildBody = (withThinking) =>
      JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: user }] }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json', // Gemini JSON mode
          maxOutputTokens: 8192,
          ...(withThinking ? { thinkingConfig: { thinkingLevel } } : {}),
        },
      });

    const request = (withThinking) =>
      fetchWithRetry(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: buildBody(withThinking),
      });

    let res;
    const useThinking = thinkingLevel !== 'none';
    try {
      res = await request(useThinking);
    } catch (err) {
      // Some models reject thinkingConfig -> retry once without it
      if (useThinking && err.status === 502 && /400/.test(err.message) && /thinking/i.test(err.message)) {
        res = await request(false);
      } else {
        throw err;
      }
    }

    const data = await res.json();
    const parts = data?.candidates?.[0]?.content?.parts || [];
    const text = parts.filter((p) => !p.thought).map((p) => p.text || '').join('');
    if (!text) {
      const reason = data?.candidates?.[0]?.finishReason || data?.promptFeedback?.blockReason || 'unknown';
      throw new HttpError(502, `Empty response from Gemini (reason: ${reason})`);
    }
    return text;
  },

  async mock() {
    // Static findings are merged in by the analyzer; return an empty skeleton
    return JSON.stringify({
      summary: 'Mock mode: showing static-analysis findings only. Set LLM_PROVIDER=gemini for full AI review.',
      approach: 'unknown',
      isLikelyCorrect: null,
      complexity: { time: '?', space: '?' },
      issues: [],
      edgeCases: [],
      optimized: null,
      tags: [],
      tips: ['Add a GEMINI_API_KEY to get logical-error detection and optimized solutions.'],
    });
  },
};

async function fetchWithRetry(url, options, retries = 2) {
  for (let attempt = 0; ; attempt++) {
    let res;
    try {
      res = await fetch(url, { ...options, signal: AbortSignal.timeout(TIMEOUT_MS()) });
    } catch (err) {
      if (err.name === 'TimeoutError' || err.name === 'AbortError') {
        throw new HttpError(
          504,
          `The AI took longer than ${Math.round(TIMEOUT_MS() / 1000)}s to respond. Try again, use shorter code, or set LLM_TIMEOUT_MS higher in server/.env.`
        );
      }
      throw new HttpError(502, `Could not reach the LLM API: ${err.cause?.code || err.message}`);
    }
    if (res.ok) return res;
    // Retry on rate limit / transient server errors with exponential backoff
    if ((res.status === 429 || res.status >= 500) && attempt < retries) {
      await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt));
      continue;
    }
    const body = await res.text();
    throw new HttpError(502, `LLM API error ${res.status}: ${body.slice(0, 300)}`);
  }
}

export async function complete(prompt) {
  const name = process.env.LLM_PROVIDER || 'gemini';
  const provider = providers[name];
  if (!provider) throw new HttpError(500, `Unknown LLM_PROVIDER "${name}"`);
  return provider(prompt);
}

/** Robust JSON extraction: models sometimes wrap JSON in ``` fences or add prose. */
export function parseJsonResponse(text) {
  try {
    return JSON.parse(text);
  } catch {
    const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
    const candidate = fenced ? fenced[1] : text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1);
    try {
      return JSON.parse(candidate);
    } catch {
      throw new HttpError(502, 'Could not parse LLM response as JSON');
    }
  }
}
