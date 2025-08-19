import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

const app = express();

app.use(helmet());
app.use(cors({ origin: [process.env.CORS_ORIGIN_WEB || '*', process.env.CORS_ORIGIN_MOBILE || '*'], credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 200 }));

// Initialize database connection
import './config/database';

import apiRouter from './api/routes/index';

app.use('/api', apiRouter);

export default app;



