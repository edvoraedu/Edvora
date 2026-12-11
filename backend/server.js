import dotenv from "dotenv";
import path from "path";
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
import teacherRoutes from './routes/teacherRoutes.js';
import subjectRoutes from './routes/subjectRoutes.js';
import classRoutes from './routes/classRoutes.js';
import marksRoutes from './routes/marksRoutes.js';
import studyMaterialRoutes from './routes/studyMaterialRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import publicRoutes from './routes/publicRoutes.js';
import videoRoutes from './routes/videoRoutes.js';

const app = express();
const PORT = process.env.PORT || 4000;

// CORS Configuration
const corsOptions = {
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps, curl, Postman)
    if (!origin) return callback(null, true);

    const allowedOrigins = [
      'http://localhost:5173',
      'http://localhost:3000',
      'http://127.0.0.1:5173',
      'http://localhost:4000',
      // Add production URLs here
      process.env.FRONTEND_URL
    ].filter(Boolean);

    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    // In production, allow the deployed frontend URL
    if (process.env.NODE_ENV === 'production' && process.env.FRONTEND_URL) {
      const frontendUrl = process.env.FRONTEND_URL.replace(/\/$/, '');
      if (origin === frontendUrl) {
        return callback(null, true);
      }
    }

    // Reject unknown origins in production
    if (process.env.NODE_ENV === 'production') {
      return callback(new Error('Not allowed by CORS'));
    }

    // In development, allow localhost origins
    if (origin.includes('localhost') || origin.includes('127.0.0.1')) {
      return callback(null, true);
    }

    return callback(new Error('Not allowed by CORS'));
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

// Public Routes (No authentication required)
app.use('/api/public', publicRoutes);

// Alias for settings API (legacy compatibility)
app.get('/api/settings', async (req, res) => {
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

// Video Routes
app.use('/api/students/videos', videoRoutes);

// Health check
app.get('/api/health', (req, res) => {
    res.status(200).json({ status: 'OK', message: 'Auth Server is running' });
});

// Connect to Database
connectDB().catch((err) => {
  console.error("Database connection error:", err);
});

// Start server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server Started on http://0.0.0.0:${PORT}`);
});
