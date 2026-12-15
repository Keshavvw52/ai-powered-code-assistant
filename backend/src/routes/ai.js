// All AI-powered endpoints. Each one validates input, builds a prompt,
// calls Gemini (streamed or as JSON) and records the result in history
// for signed-in users.
import { Router } from 'express';
import { z } from 'zod';
import { LANGUAGES } from '../config/index.js';
import { generateContent, generateJson, streamContent, stripCodeFences, toUserMessage } from '../services/llm-client.js';
import {
  buildGeneratePrompt,
  buildRefinePrompt,
  buildReviewPrompt,
  buildExplainPrompt,
  buildDocumentPrompt,
  buildTestPrompt,
  buildTranslatePrompt,
  buildRefactorPrompt,
  buildDetectLanguagePrompt,
} from '../prompts/index.js';
import { optionalAuth } from '../middleware/auth.js';
import { run } from '../models/database.js';

const router = Router();
router.use(optionalAuth);

const language = z.enum(LANGUAGES);
const code = (min = 5) => z.string().trim().min(min, 'Add some code to the editor first').max(50000, 'File is too large (50k characters max)');

function recordHistory(req, actionType, lang, prompt, response) {
  if (!req.user || response == null) return;
  run(
    'INSERT INTO history (user_id, action_type, language, prompt, response) VALUES (?, ?, ?, ?, ?)',
    [req.user.id, actionType, lang, String(prompt).slice(0, 500), typeof response === 'string' ? response : JSON.stringify(response)],
  );
}

function validate(schema, req, res) {
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0].message });
    return null;
  }
  return parsed.data;
}

function sendError(res, err) {
  console.error('[ai]', err?.message || err);
  const status = err?.status === 502 || err?.status === 503 ? err.status : 500;
  res.status(status).json({ error: err?.status === 502 ? err.message : toUserMessage(err) });
}

/**
 * Shared handler for text endpoints that support streaming.
 * `meta` = { action, language, promptForHistory }
 */
async function streamOrSend(req, res, prompt, stream, meta, options) {
  if (stream) {
    const text = await streamContent(prompt, req, res, options);
    recordHistory(req, meta.action, meta.language, meta.promptForHistory, text);
    return;
  }
  try {
    const text = stripCodeFences(await generateContent(prompt, options));
    recordHistory(req, meta.action, meta.language, meta.promptForHistory, text);
    res.json({ result: text });
  } catch (err) {
    sendError(res, err);
  }
}

async function jsonEndpoint(req, res, prompt, meta, options) {
  try {
    const result = await generateJson(prompt, options);
    recordHistory(req, meta.action, meta.language, meta.promptForHistory, result);
    res.json(result);
  } catch (err) {
    sendError(res, err);
  }
}

// ── Generate ──────────────────────────────────────────────────────────────
const generateSchema = z.object({
  language,
  prompt: z.string().trim().min(10, 'Describe what you want in at least 10 characters').max(2000),
  complexity: z.enum(['snippet', 'function', 'module', 'boilerplate']).default('function'),
  existingCode: z.string().max(50000).optional(),
  stream: z.boolean().default(true),
});

router.post('/generate', async (req, res) => {
  const data = validate(generateSchema, req, res);
  if (!data) return;
  await streamOrSend(req, res, buildGeneratePrompt(data), data.stream, {
    action: 'generate', language: data.language, promptForHistory: data.prompt,
  });
});

const refineSchema = z.object({
  language,
  existingCode: z.string().min(1).max(50000),
  refinement: z.string().trim().min(5, 'Describe the change in at least 5 characters').max(1000),
  stream: z.boolean().default(true),
});

router.post('/generate/refine', async (req, res) => {
  const data = validate(refineSchema, req, res);
  if (!data) return;
  await streamOrSend(req, res, buildRefinePrompt(data), data.stream, {
    action: 'generate', language: data.language, promptForHistory: `Refine: ${data.refinement}`,
  });
});

// ── Review / Explain / Refactor (structured JSON) ─────────────────────────
router.post('/review', async (req, res) => {
  const data = validate(z.object({ language, code: code(10) }), req, res);
  if (!data) return;
  await jsonEndpoint(req, res, buildReviewPrompt(data), {
    action: 'review', language: data.language, promptForHistory: data.code,
  }, { temperature: 0.3 });
});

router.post('/explain', async (req, res) => {
  const schema = z.object({ language, code: code(), depth: z.enum(['beginner', 'intermediate', 'expert']).default('intermediate') });
  const data = validate(schema, req, res);
  if (!data) return;
  await jsonEndpoint(req, res, buildExplainPrompt(data), {
    action: 'explain', language: data.language, promptForHistory: data.code,
  }, { temperature: 0.4 });
});

router.post('/refactor', async (req, res) => {
  const data = validate(z.object({ language, code: code(10) }), req, res);
  if (!data) return;
  await jsonEndpoint(req, res, buildRefactorPrompt(data), {
    action: 'refactor', language: data.language, promptForHistory: data.code,
  }, { temperature: 0.3 });
});

// ── Docs / Tests / Translate (streamed text) ──────────────────────────────
const codeSchema = z.object({ language, code: code(), stream: z.boolean().default(true) });

router.post('/document', async (req, res) => {
  const data = validate(codeSchema, req, res);
  if (!data) return;
  await streamOrSend(req, res, buildDocumentPrompt(data), data.stream, {
    action: 'document', language: data.language, promptForHistory: data.code,
  }, { temperature: 0.3 });
});

router.post('/tests', async (req, res) => {
  const data = validate(codeSchema, req, res);
  if (!data) return;
  await streamOrSend(req, res, buildTestPrompt(data), data.stream, {
    action: 'tests', language: data.language, promptForHistory: data.code,
  }, { temperature: 0.4 });
});

const translateSchema = z.object({
  sourceLanguage: language,
  targetLanguage: language,
  code: code(),
  stream: z.boolean().default(true),
}).refine((d) => d.sourceLanguage !== d.targetLanguage, { message: 'Pick a target language different from the source' });

router.post('/translate', async (req, res) => {
  const data = validate(translateSchema, req, res);
  if (!data) return;
  await streamOrSend(req, res, buildTranslatePrompt(data), data.stream, {
    action: 'translate', language: `${data.sourceLanguage}->${data.targetLanguage}`, promptForHistory: data.code,
  }, { temperature: 0.4 });
});

// ── Language detection ────────────────────────────────────────────────────
router.post('/detect-language', async (req, res) => {
  const data = validate(z.object({ code: code() }), req, res);
  if (!data) return;
  try {
    res.json(await generateJson(buildDetectLanguagePrompt(data), { temperature: 0.1 }));
  } catch (err) {
    sendError(res, err);
  }
});

export default router;
