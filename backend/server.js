/**
 * EPR Solution — server.js
 * Main Express application entry point.
 *
 * Setup:
 *  1. Copy .env.example to .env and fill in your credentials
 *  2. Run: npm install
 *  3. Run: npm run dev   (development)  OR  npm start  (production)
 */

require('dotenv').config();

const express   = require('express');
const cors      = require('cors');
const mongoose  = require('mongoose');

const contactRoutes = require('./routes/contact');

const app  = express();
const PORT = process.env.PORT || 5000;

// ─────────────────────────────────────────────
// CORS — Allow requests from the frontend domain
// REPLACE: In production, restrict to your actual frontend URL via FRONTEND_URL in .env
// ─────────────────────────────────────────────
const corsOptions = {
  origin: function (origin, callback) {
    // Allow requests with no origin (e.g. server-to-server, curl) and from the configured frontend URL
    const allowedOrigins = [
      process.env.FRONTEND_URL,
      'https://eprsolution.netlify.app',
      'https://eprsolution.in',
      'https://www.eprsolution.in',
      'http://localhost:3000',
      'http://localhost:8080',
      'http://127.0.0.1:5500',
      'http://localhost:5500',
    ].filter(Boolean);

    if (!origin || allowedOrigins.includes(origin) || process.env.NODE_ENV !== 'production') {
      callback(null, true);
    } else {
      callback(new Error(`CORS policy: origin '${origin}' is not allowed`));
    }
  },
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions)); // Pre-flight for all routes

// ─────────────────────────────────────────────
// MIDDLEWARE
// ─────────────────────────────────────────────
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// ─────────────────────────────────────────────
// HEALTH CHECK
// ─────────────────────────────────────────────
app.get('/', (req, res) => {
  res.json({
    status: 'ok',
    service: 'EPR Solution API',
    timestamp: new Date().toISOString()
  });
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' });
});

// ─────────────────────────────────────────────
// ROUTES
// ─────────────────────────────────────────────
app.use('/api/contact', contactRoutes);

// ─────────────────────────────────────────────
// 404 HANDLER
// ─────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// ─────────────────────────────────────────────
// GLOBAL ERROR HANDLER
// ─────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('[EPR API Error]', err.stack || err.message);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error'
  });
});

// ─────────────────────────────────────────────
// CONNECT TO MONGODB ATLAS & START SERVER
// ─────────────────────────────────────────────
const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error('❌ MONGODB_URI is not set in .env. Please configure it and restart.');
  process.exit(1);
}

mongoose.connect(MONGODB_URI, {
  serverSelectionTimeoutMS: 8000,
  family: 4,
})
.then(() => {
  console.log('✅ MongoDB Atlas connected successfully.');
})
.catch((err) => {
  console.error('❌ MongoDB connection failed:', err.message);
  console.log('⚠️ Running server in disconnected DB mode (for testing).');
});

app.listen(PORT, () => {
  console.log(`🚀 EPR Solution API is running on http://localhost:${PORT}`);
});
