const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// ─── MIDDLEWARE ──────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logger
app.use((req, res, next) => {
  const ts = new Date().toISOString().split('T')[1].split('.')[0];
  console.log(`[${ts}] ${req.method} ${req.path}`);
  next();
});

// Serve static frontend files
app.use(express.static(path.join(__dirname, '../client')));

// ─── API ROUTES ──────────────────────────────────────────────────────────────
const apiRouter = require('./routes/api');
app.use('/api', apiRouter);

// ─── FRONTEND CATCH-ALL ──────────────────────────────────────────────────────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../client/index.html'));
});

// ─── ERROR HANDLING MIDDLEWARE ───────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err.stack);
  res.status(500).json({
    success: false,
    message: 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
  });
});

// 404 for API routes not found
app.use('/api', (req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.method} ${req.path} not found` });
});

// ─── START SERVER ────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log('');
  console.log('  ███████╗██████╗ ███████╗███████╗██╗      █████╗ ███╗  ██╗ ██████╗███████╗██╗  ██╗██╗   ██╗██████╗ ');
  console.log('  ██╔════╝██╔══██╗██╔════╝██╔════╝██║     ██╔══██╗████╗ ██║██╔════╝██╔════╝██║  ██║██║   ██║██╔══██╗');
  console.log('  █████╗  ██████╔╝█████╗  █████╗  ██║     ███████║██╔██╗██║██║     █████╗  ███████║██║   ██║██████╔╝');
  console.log('  ██╔══╝  ██╔══██╗██╔══╝  ██╔══╝  ██║     ██╔══██║██║╚████║██║     ██╔══╝  ██╔══██║██║   ██║██╔══██╗');
  console.log('  ██║     ██║  ██║███████╗███████╗███████╗██║  ██║██║  ███╝╚██████╗███████╗██║  ██║╚██████╔╝██████╔╝');
  console.log('  ╚═╝     ╚═╝  ╚═╝╚══════╝╚══════╝╚══════╝╚═╝  ╚═╝╚═╝  ╚══╝ ╚═════╝╚══════╝╚═╝  ╚═╝ ╚═════╝ ╚═════╝ ');
  console.log('');
  console.log(`  🚀 Server running at http://localhost:${PORT}`);
  console.log(`  📡 API available at http://localhost:${PORT}/api`);
  console.log('');
});

module.exports = app;
