import { Router } from 'express';
import { z } from 'zod';
import { LANGUAGES } from '../config/index.js';
import { authenticate } from '../middleware/auth.js';
import { queryAll, queryOne, run } from '../models/database.js';

const router = Router();
router.use(authenticate);

const snippetSchema = z.object({
  title: z.string().trim().min(1, 'Give the snippet a title').max(200),
  language: z.enum(LANGUAGES),
  code: z.string().min(1, 'Snippet is empty').max(50000),
  tags: z.array(z.string().trim().min(1).max(30)).max(10).default([]),
});

const parseTags = (s) => {
  try { return JSON.parse(s.tags || '[]'); } catch { return []; }
};

router.get('/', (req, res) => {
  const { search, language } = req.query;
  let sql = 'SELECT * FROM snippets WHERE user_id = ?';
  const params = [req.user.id];

  if (typeof language === 'string' && language) { sql += ' AND language = ?'; params.push(language); }
  if (typeof search === 'string' && search) {
    sql += ' AND (title LIKE ? OR code LIKE ? OR tags LIKE ?)';
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }
  sql += ' ORDER BY created_at DESC, id DESC';

  res.json({ snippets: queryAll(sql, params).map((s) => ({ ...s, tags: parseTags(s) })) });
});

router.post('/', (req, res) => {
  const parsed = snippetSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message });

  const { title, language, code, tags } = parsed.data;
  const { lastId } = run(
    'INSERT INTO snippets (user_id, title, language, code, tags) VALUES (?, ?, ?, ?, ?)',
    [req.user.id, title, language, code, JSON.stringify(tags)],
  );
  const snippet = queryOne('SELECT * FROM snippets WHERE id = ?', [lastId]);
  res.status(201).json({ snippet: { ...snippet, tags } });
});

router.delete('/:id', (req, res) => {
  const { changes } = run('DELETE FROM snippets WHERE id = ? AND user_id = ?', [Number(req.params.id), req.user.id]);
  if (!changes) return res.status(404).json({ error: 'Snippet not found' });
  res.json({ success: true });
});

export default router;
