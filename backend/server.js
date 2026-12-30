import dotenv from "dotenv";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Explicitly load .env from backend directory
dotenv.config({ path: path.join(__dirname, '.env') });
dotenv.config();

import { connectDB } from "./config/db.js";
// Must stay above the routes: it adds itself to every model, and only to models made after it
import { auditTrail } from './services/auditTrail.js';
import express from "express";
import cors from "cors";
import authRoutes from './routes/authRoutes.js';
import studentAuthRoutes from './routes/studentRoutes.js';
import superAdminRoutes from './routes/superAdminRoutes.js';
import teacherRoutes from './routes/teacherRoutes.js';
import subjectRoutes from './routes/subjectRoutes.js';
import classRoutes from './routes/classRoutes.js';
import marksRoutes from './routes/marksRoutes.js';
import studyMaterialRoutes from './routes/studyMaterialRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import publicRoutes from './routes/publicRoutes.js';
import videoRoutes from './routes/videoRoutes.js';
import { redirectLiveTicket } from './controllers/liveClassController.js';
import { catalogCache, clearCatalogCacheOnWrite } from './middleware/catalogCache.js';

const app = express();
const PORT = process.env.PORT || 4000;

// Behind Hostinger's proxy (HTTPS terminates there)
app.set('trust proxy', 1);

// CORS Configuration
// Frontend and API are served from the same domain in production, so CORS is
// only needed for local development or extra origins listed in CORS_ORIGINS
// (comma separated, e.g. "https://edvora.lk,https://www.edvora.lk").
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:3000',
  'http://127.0.0.1:5173',
  'http://localhost:4000',
  'https://edvora.lk',
  'https://www.edvora.lk',
  process.env.FRONTEND_URL,
  ...(process.env.CORS_ORIGINS || '').split(','),
]
  .filter(Boolean)
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const corsOptions = {
  origin: function (origin, callback) {
    // No Origin header (same-origin GET, curl, Postman, mobile apps)
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) return callback(null, true);
    if (process.env.NODE_ENV !== 'production' &&
        (origin.includes('localhost') || origin.includes('127.0.0.1'))) {
      return callback(null, true);
    }
    // Unknown origin: send no CORS headers instead of throwing a 500.
    // The browser blocks cross-site calls itself; same-origin requests
    // (the frontend served by this server) keep working.
    return callback(null, false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept', 'X-Playback-Token'],
  exposedHeaders: ['Content-Range', 'X-Content-Range'],
  maxAge: 600
};

// Middleware
app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/api', clearCatalogCacheOnWrite);
app.use('/api', auditTrail);

// Auth Routes
app.use('/api/admin/auth', authRoutes);
// Video routes are mounted before the general student routes so paths like
// /api/students/videos/... are never caught by /api/students/:id handlers
app.use('/api/students/videos', videoRoutes);
app.use('/api/students', studentAuthRoutes);
app.use('/api/super-admin', superAdminRoutes);

// Single-use Zoom join tickets (opened by the browser, the ticket is the auth)
app.get('/api/live/go/:ticket', redirectLiveTicket);

// Public Routes (No authentication required)
app.use('/api/public', publicRoutes);

// Alias for settings API (legacy compatibility)
app.get('/api/settings', catalogCache, async (req, res) => {
  try {
    const Settings = (await import('./models/Settings.js')).default;
    let settings = await Settings.findOne();
    if (!settings) {
      settings = await Settings.create({});
    }
    res.status(200).json({
      success: true,
      data: {
        instituteName: settings.instituteName || 'Edvora',
        instituteLogo: settings.instituteLogo || '',
        landingPageConfig: settings.landingPageConfig || {},
        themeConfig: settings.themeConfig || {}
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Teacher Routes
app.use('/api/teacher', teacherRoutes);

// LMS Routes
app.use('/api/subjects', subjectRoutes);
app.use('/api/classes', classRoutes);
app.use('/api/marks', marksRoutes);
app.use('/api/study-materials', studyMaterialRoutes);
app.use('/api/notifications', notificationRoutes);

// Health check
app.all('/api/health', (req, res) => {
    res.status(200).json({ status: 'OK', message: 'Auth Server is running' });
});

// Unknown API routes return JSON 404 instead of the frontend page
app.use('/api', (req, res) => {
  res.status(404).json({ success: false, message: 'API route not found' });
});

// Locally stored uploads (used when S3 is not configured) + repo-level uploads/teachers
app.use('/uploads/slips', (req, res) => res.sendStatus(404)); // payment slips are private
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// Browser tab icon, home-screen icon and link previews: the uploaded logo as a square,
// or the default file in the frontend when none is uploaded.
app.get(['/logo.png', '/favicon.ico'], async (req, res, next) => {
  let logo = '';
  try {
    const Settings = (await import('./models/Settings.js')).default;
    logo = (await Settings.findOne().select('instituteLogo').lean())?.instituteLogo || '';
  } catch (error) {
    console.error('Logo lookup failed:', error.message);
  }
  // A logo kept in the uploads folder is lost at a redeploy: use the default one then
  if (logo.startsWith('/uploads/') && !fs.existsSync(path.join(__dirname, logo))) logo = '';
  res.set('Cache-Control', 'no-cache');
  if (logo) return res.redirect(logo.replace('/c_limit,w_1200/f_auto,q_auto/', '/c_pad,b_transparent,w_256,h_256/f_png/'));
  if (req.path === '/favicon.ico') return res.redirect('/logo.png');
  return next();
});

// Serve the built React frontend (frontend/dist) from the same domain
const frontendDist = process.env.FRONTEND_DIST
  ? path.resolve(process.env.FRONTEND_DIST)
  : path.join(__dirname, '..', 'frontend', 'dist');
const frontendIndex = path.join(frontendDist, 'index.html');

if (fs.existsSync(frontendIndex)) {
  // Hashed build assets can be cached for a long time
  app.use('/assets', express.static(path.join(frontendDist, 'assets'), {
    immutable: true,
    maxAge: '1y',
    fallthrough: false, // a missing old asset is a real 404, never index.html
  }));
  app.use(express.static(frontendDist, { index: false }));

  // Single-page app fallback: every other GET returns index.html
  app.get(/^\/(?!api\/|uploads\/).*/, (req, res) => {
    res.set('Cache-Control', 'no-cache');
    res.sendFile(frontendIndex);
  });
  console.log(`Serving frontend from ${frontendDist}`);
} else {
  console.warn(`Frontend build not found at ${frontendDist}. Run "npm run build" in the project root.`);
}

// Connect to Database
connectDB().catch((err) => {
  console.error("Database connection error:", err);
});

// Start server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server Started on http://0.0.0.0:${PORT}`);
});
