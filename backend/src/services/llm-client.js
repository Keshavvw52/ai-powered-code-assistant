import { GoogleGenAI } from '@google/genai';
import { config } from '../config/index.js';

let client = null;

function getClient() {
  if (!config.geminiApiKey) {
    const err = new Error('The AI service is not configured on the server (missing GEMINI_API_KEY).');
    err.status = 503;
    throw err;
  }
  if (!client) client = new GoogleGenAI({ apiKey: config.geminiApiKey });
  return client;
}

function buildConfig(options = {}) {
  return {
    temperature: options.temperature ?? 0.7,
    maxOutputTokens: options.maxTokens ?? 8192,
    ...(options.json ? { responseMimeType: 'application/json' } : {}),
  };
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function isRetryable(err) {
  const status = err?.status ?? err?.code;
  return status === 429 || status === 500 || status === 503;
}

/** Turn SDK errors into something safe and useful to show a user. */
export function toUserMessage(err) {
  const status = err?.status ?? err?.code;
  if (status === 429) return 'The AI provider is rate limiting requests. Try again in a minute.';
  if (status === 503 && err?.message?.includes('GEMINI_API_KEY')) return err.message;
  if (status === 503 || status === 500) return 'The AI provider is temporarily unavailable. Try again shortly.';
  if (status === 400 || status === 403) return 'The AI provider rejected the request. Check the server API key and model.';
  return 'Something went wrong while talking to the AI provider.';
}

export async function generateContent(prompt, options = {}) {
  const ai = getClient();
  const maxAttempts = 3;

  for (let attempt = 1; ; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: config.geminiModel,
        contents: prompt,
        config: buildConfig(options),
      });
      return response.text ?? '';
    } catch (err) {
      if (attempt < maxAttempts && isRetryable(err)) {
        await sleep(800 * attempt);
        continue;
      }
      throw err;
    }
  }
}

/** Ask for JSON and parse it. Falls back to stripping code fences if needed. */
export async function generateJson(prompt, options = {}) {
  const raw = await generateContent(prompt, { ...options, json: true });
  try {
    return JSON.parse(raw);
  } catch {
    const cleaned = raw.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
    try {
      return JSON.parse(cleaned);
    } catch {
      const err = new Error('The AI returned a malformed response. Please try again.');
      err.status = 502;
      throw err;
    }
  }
}

/**
 * Stream tokens to the client as Server-Sent Events.
 * Resolves with the full text (or null if the stream failed / client left),
 * and never rejects, so callers can't crash the process.
 */
export async function streamContent(prompt, req, res, options = {}) {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();

  const send = (payload) => {
    if (!res.writableEnded) res.write(`data: ${JSON.stringify(payload)}\n\n`);
  };

  let clientGone = false;
  res.on('close', () => { clientGone = true; });

  let full = '';
  try {
    const ai = getClient();
    const stream = await ai.models.generateContentStream({
      model: config.geminiModel,
      contents: prompt,
      config: buildConfig(options),
    });

    for await (const chunk of stream) {
      if (clientGone) return null;
      const text = chunk.text;
      if (text) {
        full += text;
        send({ token: text });
      }
    }

    send({ done: true });
    return full;
  } catch (err) {
    console.error('[stream]', err?.message || err);
    send({ error: toUserMessage(err) });
    return null;
  } finally {
    if (!res.writableEnded) res.end();
  }
}

/** Remove a stray markdown fence if the model wraps code despite instructions. */
export function stripCodeFences(text) {
  const match = text.trim().match(/^```[\w+-]*\n([\s\S]*?)\n?```$/);
  return match ? match[1] : text;
}
