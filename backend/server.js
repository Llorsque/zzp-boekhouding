const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files (uploads, logo's)
const uploadsDir = path.join(__dirname, 'data', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
app.use('/uploads', express.static(uploadsDir));

// Initialize database
require('./database/db');

// Routes
app.use('/api/settings', require('./routes/settings'));
app.use('/api/klanten', require('./routes/klanten'));
app.use('/api/facturen', require('./routes/facturen'));
app.use('/api/offertes', require('./routes/offertes'));
app.use('/api/uitgaven', require('./routes/uitgaven'));
app.use('/api/rapporten', require('./routes/rapporten'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'ZZP Boekhouding API draait!' });
});

app.listen(PORT, () => {
  console.log(`🚀 Server draait op http://localhost:${PORT}`);
});
