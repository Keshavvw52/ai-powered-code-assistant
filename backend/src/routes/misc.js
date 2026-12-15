import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { queryAll, queryOne, run } from '../models/database.js';

const router = Router();

router.get('/history', authenticate, (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 50, 200);
  const history = queryAll(
    `SELECT id, action_type, language, prompt, created_at FROM history
     WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT ?`,
    [req.user.id, limit],
  );
  res.json({ history });
});

router.get('/history/:id', authenticate, (req, res) => {
  const item = queryOne('SELECT * FROM history WHERE id = ? AND user_id = ?', [Number(req.params.id), req.user.id]);
  if (!item) return res.status(404).json({ error: 'Not found' });
  res.json({ item });
});

router.delete('/history', authenticate, (req, res) => {
  run('DELETE FROM history WHERE user_id = ?', [req.user.id]);
  res.json({ success: true });
});

router.get('/health', (req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

export default router;
