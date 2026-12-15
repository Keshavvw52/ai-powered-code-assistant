import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { config } from './config/index.js';
import { initDb } from './models/database.js';

import authRoutes from './routes/auth.js';
import aiRoutes from './routes/ai.js';
import snippetsRoutes from './routes/snippets.js';
import miscRoutes from './routes/misc.js';

const app = express();

// Render, Railway, Fly etc. sit behind one proxy hop; needed for correct
// client IPs in rate limiting.
app.set('trust proxy', 1);

const allowedOrigins = new Set(['http://localhost:5173', 'http://localhost:4173', ...config.frontendUrls]);

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({
  origin(origin, callback) {
    // Same-origin / curl requests have no Origin header.
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    return callback(null, false);
  },
}));
app.use(express.json({ limit: '2mb' }));

const json429 = (message) => (req, res) => res.status(429).json({ error: message });

app.use('/api/', rateLimit({
  windowMs: 60_000, limit: 120, standardHeaders: 'draft-7', legacyHeaders: false,
  handler: json429('Too many requests. Slow down a little.'),
}));

const aiPaths = ['/generate', '/review', '/explain', '/document', '/tests', '/translate', '/refactor', '/detect-language'];
app.use(aiPaths.map((p) => `/api${p}`), rateLimit({
  windowMs: 60_000, limit: 20, standardHeaders: 'draft-7', legacyHeaders: false,
  handler: json429('You have hit the AI limit of 20 requests per minute. Try again shortly.'),
}));

app.use('/api/auth', rateLimit({
  windowMs: 15 * 60_000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false,
  handler: json429('Too many sign-in attempts. Try again in a few minutes.'),
}), authRoutes);
app.use('/api/snippets', snippetsRoutes);
app.use('/api', aiRoutes);
app.use('/api', miscRoutes);

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err?.type === 'entity.too.large') return res.status(413).json({ error: 'Request body is too large' });
  if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON body' });
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

// Never let a stray rejection take the whole server down.
process.on('unhandledRejection', (reason) => console.error('[unhandledRejection]', reason));

async function start() {
  await initDb();
  app.listen(config.port, () => {
    console.log(`Server listening on http://localhost:${config.port}`);
    console.log(`Gemini: ${config.geminiApiKey ? `configured (${config.geminiModel})` : 'MISSING GEMINI_API_KEY'}`);
  });
}

start().catch((err) => {
  console.error(err);
  process.exit(1);
});
