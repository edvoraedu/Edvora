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
import express from "express";
import cors from "cors";
import authRoutes from './routes/authRoutes.js';
import studentAuthRoutes from './routes/studentRoutes.js';
import superAdminRoutes from './routes/superAdminRoutes.js';

const app = express();
const PORT = process.env.PORT || 4000;

// Behind Hostinger's proxy (HTTPS terminates there)
app.set('trust proxy', 1);

// CORS Configuration
// Frontend and API are served from the same domain in production, so CORS is
// only needed for local development or extra origins listed in CORS_ORIGINS
// (comma separated, e.g. "https://edvora.lk,https://www.edvora.lk").
const allowedOrigins = (process.env.CORS_ORIGINS || '')
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const corsOptions = {
  origin: function (origin, callback) {
    if (!origin) return callback(null, true);
    if (allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept'],
  exposedHeaders: ['Content-Range', 'X-Content-Range'],
  maxAge: 600
};

// Middleware
app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Auth Routes
app.use('/api/admin/auth', authRoutes);
app.use('/api/students', studentAuthRoutes);
app.use('/api/super-admin', superAdminRoutes);

// Health check
app.get('/api/health', (req, res) => {
    res.status(200).json({ status: 'OK', message: 'Auth Server is running' });
});

// Unknown API routes return JSON 404 instead of the frontend page
app.use('/api', (req, res) => {
  res.status(404).json({ success: false, message: 'API route not found' });
});

// Locally stored uploads (used when S3 is not configured)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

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
