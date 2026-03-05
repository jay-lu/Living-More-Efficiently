require('dotenv').config();
const express = require('express');
const cors = require('cors');

const authRoutes       = require('./routes/auth');
const recordsRoutes    = require('./routes/records');
const categoriesRoutes = require('./routes/categories');
const statsRoutes      = require('./routes/stats');
const analysisRoutes   = require('./routes/analysis');

const app = express();

app.use(cors({ origin: process.env.FLASK_ORIGIN || 'http://localhost:5000' }));
app.use(express.json());

app.use('/api/auth',       authRoutes);
app.use('/api/records',    recordsRoutes);
app.use('/api/categories', categoriesRoutes);
app.use('/api/stats',      statsRoutes);
app.use('/api/analysis',   analysisRoutes);

// Health check
app.get('/health', (req, res) => res.json({ status: 'ok' }));

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`LME backend running on port ${PORT}`));
