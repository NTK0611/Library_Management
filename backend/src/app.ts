import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'node:path';
import { ErrorCode } from './common/errors/error-code';
import { env } from './config/env.config';
import { setupSwagger } from './config/swagger';
import { errorMiddleware } from './middlewares/error.middleware';
import { rateLimitMiddleware } from './middlewares/rate-limit.middleware';
import { authRouter } from './modules/auth/auth.route';
import { usersRouter } from './modules/users/route';
import { booksRouter } from './modules/books/route';
import { categoriesRouter } from './modules/categories/route';
import { authorsRouter } from './modules/authors/route';
import { copiesRouter } from './modules/copies/copy.route';
import { settingsRouter } from './modules/settings/setting.route';
import { auditLogsRouter } from './modules/audit-logs/audit.route';
import { reportsRouter } from './modules/reports/report.route';
import { importsRouter } from './modules/imports/import.route';
import { borrowRecordsRouter } from './modules/borrow-records/route';
import { reservationsRouter } from './modules/reservations/route';
import { finesRouter } from './modules/fines/route';

const normalizeOrigin = (origin: string): string => origin.trim().replace(/\/+$/, '');

const allowedOrigins = new Set<string>(
  env.clientUrl
    .split(',')
    .map(normalizeOrigin)
    .filter(Boolean),
);
if (!process.env.CLIENT_URL) {
  allowedOrigins.add('https://library-app-vn.up.railway.app');
}

export const app = express();
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.has(normalizeOrigin(origin))) {
        callback(null, true);
        return;
      }
      callback(null, false);
    },
  }),
);
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }),
);
app.use(morgan('dev'));
app.use(express.json());
app.use(rateLimitMiddleware());
app.use('/uploads', express.static(path.resolve(__dirname, '../uploads')));
setupSwagger(app);
app.get('/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/users', usersRouter);
app.use('/api/v1/books', booksRouter);
app.use('/api/v1/categories', categoriesRouter);
app.use('/api/v1/authors', authorsRouter);
app.use('/api/v1/copies', copiesRouter);
app.use('/api/v1/settings', settingsRouter);
app.use('/api/v1/audit-logs', auditLogsRouter);
app.use('/api/v1/reports', reportsRouter);
app.use('/api/v1/imports', importsRouter);
app.use('/api/v1/borrow-records', borrowRecordsRouter);
app.use('/api/v1/reservations', reservationsRouter);
app.use('/api/v1/fines', finesRouter);
app.use((_req, res) => {
  res.status(404).json({ message: 'Route not found', errorCode: ErrorCode.NOT_FOUND });
});
app.use(errorMiddleware);
