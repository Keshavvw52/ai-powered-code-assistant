const DEV_SECRET = 'dev-secret-change-in-production';

export const config = {
  port: Number(process.env.PORT) || 5000,
  jwtSecret: process.env.JWT_SECRET || DEV_SECRET,
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
  nodeEnv: process.env.NODE_ENV || 'development',
  // Comma-separated list, e.g. "https://app.example.com,https://preview.example.com"
  frontendUrls: (process.env.FRONTEND_URL || '')
    .split(',')
    .map((url) => url.trim().replace(/\/$/, ''))
    .filter(Boolean),
  seedDemoUser: process.env.SEED_DEMO_USER !== 'false',
  bcryptRounds: 10,
  jwtExpiry: '7d',
};

if (config.nodeEnv === 'production' && config.jwtSecret === DEV_SECRET) {
  throw new Error('JWT_SECRET must be set in production');
}

export const LANGUAGES = ['python', 'javascript', 'typescript', 'go', 'java', 'rust', 'cpp'];
