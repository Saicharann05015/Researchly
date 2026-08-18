require('dotenv').config();
require('express-async-errors');

const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const compression = require('compression');
const connectDB = require('./src/config/db');
const errorHandler = require('./src/middleware/errorHandler');

// Route imports
const authRoutes = require('./src/routes/auth.routes');
const surveyRoutes = require('./src/routes/survey.routes');
const publicRoutes = require('./src/routes/public.routes');
const responseRoutes = require('./src/routes/response.routes');

const app = express();

// Connect to MongoDB
connectDB();

// ─── Security Headers via helmet ───────────────────────────────────────────
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"], // React dev/prod needs these
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        imgSrc: ["'self'", 'data:', 'https:'],
        connectSrc: ["'self'"],
        frameSrc: ["'none'"],
        objectSrc: ["'none'"],
        upgradeInsecureRequests: process.env.NODE_ENV === 'production' ? [] : null,
      },
    },
    // Enforce HTTPS in production via HSTS
    hsts:
      process.env.NODE_ENV === 'production'
        ? { maxAge: 31536000, includeSubDomains: true, preload: true }
        : false,
    // Prevent MIME sniffing
    noSniff: true,
    // Prevent clickjacking
    frameguard: { action: 'deny' },
    // Remove X-Powered-By
    hidePoweredBy: true,
  })
);

// ─── Gzip Compression ───────────────────────────────────────────────────────
app.use(compression());

// ─── CORS ───────────────────────────────────────────────────────────────────
// CLIENT_URL can be comma-separated for multiple origins, e.g.:
// CLIENT_URL=https://researchly.vercel.app,http://localhost:5173
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim());

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (server-to-server, mobile apps, curl)
      if (!origin) return callback(null, true);

      // Exact match check
      if (allowedOrigins.includes(origin)) return callback(null, true);

      // Allow all Vercel preview deployment URLs for the same project
      // e.g. researchly-xyz123.vercel.app, researchly-git-main.vercel.app
      if (
        process.env.VERCEL_PROJECT_NAME &&
        origin.endsWith('.vercel.app') &&
        origin.includes(process.env.VERCEL_PROJECT_NAME)
      ) {
        return callback(null, true);
      }

      // Allow localhost on any port in development
      if (process.env.NODE_ENV !== 'production' && /^http:\/\/localhost(:\d+)?$/.test(origin)) {
        return callback(null, true);
      }

      // Hardcoded fallback for the known production URL
      if (origin === 'https://researchly-six.vercel.app') {
        return callback(null, true);
      }

      callback(new Error(`CORS: origin '${origin}' not allowed.`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// ─── Body Parsing with strict size limits ───────────────────────────────────
app.use(express.json({ limit: '50kb' }));
app.use(express.urlencoded({ limit: '50kb', extended: false }));
app.use(cookieParser());

// ─── Routes ─────────────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/surveys', surveyRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/surveys', responseRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ─── Centralized error handler (must be last) ────────────────────────────────
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT} in ${process.env.NODE_ENV || 'development'} mode`);
});
