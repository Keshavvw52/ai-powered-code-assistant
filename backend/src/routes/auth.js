import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { config } from '../config/index.js';
import { queryOne, run } from '../models/database.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

const email = z.string().trim().toLowerCase().email('Enter a valid email address');

const signupSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email,
  password: z.string().min(8, 'Password must be at least 8 characters').max(200),
});

const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Enter your password'),
});

const signToken = (userId) => jwt.sign({ userId }, config.jwtSecret, { expiresIn: config.jwtExpiry });

router.post('/signup', async (req, res) => {
  const parsed = signupSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message });

  const { name, email, password } = parsed.data;
  if (queryOne('SELECT id FROM users WHERE email = ?', [email])) {
    return res.status(409).json({ error: 'An account with this email already exists' });
  }

  const passwordHash = await bcrypt.hash(password, config.bcryptRounds);
  const { lastId } = run('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)', [name, email, passwordHash]);

  res.status(201).json({ token: signToken(lastId), user: { id: lastId, name, email } });
});

router.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message });

  const { email, password } = parsed.data;
  const user = queryOne('SELECT * FROM users WHERE email = ?', [email]);
  const valid = user && (await bcrypt.compare(password, user.password_hash));
  if (!valid) return res.status(401).json({ error: 'Incorrect email or password' });

  res.json({ token: signToken(user.id), user: { id: user.id, name: user.name, email: user.email } });
});

router.get('/me', authenticate, (req, res) => {
  res.json({ user: req.user });
});

export default router;
