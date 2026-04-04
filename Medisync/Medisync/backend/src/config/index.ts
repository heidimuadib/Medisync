import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Load .env from the backend root no matter if running from src/ or dist/
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendEnvPath = path.resolve(__dirname, '../../.env');
dotenv.config({ path: backendEnvPath });
// Fallback to CWD .env (e.g., when running with tsx from project root)
dotenv.config();

export const config = {
  port: Number(process.env.PORT || 3001),
  jwtSecret: process.env.JWT_SECRET || 'dev-secret',
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
  googleClientIdWeb: process.env.GOOGLE_CLIENT_ID_WEB || '',
  googleClientSecretWeb: process.env.GOOGLE_CLIENT_SECRET_WEB || '',
  googleRefreshToken: process.env.GOOGLE_REFRESH_TOKEN || '',
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 5432,
    user: process.env.DB_USER || 'user',
    password: process.env.DB_PASSWORD || 'password',
    database: process.env.DB_NAME || 'medisync',
  },
  cors: {
    origin_web: process.env.CORS_ORIGIN_WEB || '*',
    origin_mobile: process.env.CORS_ORIGIN_MOBILE || '*'
  },
  redisUrl: process.env.REDIS_URL || null,
  icd: {
    clientId: process.env.ICD_CLIENT_ID || '',
    clientSecret: process.env.ICD_CLIENT_SECRET || ''
  }
};
