const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../db/pool');

const router = express.Router();

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { login_id, password } = req.body;
  if (!login_id || !password)
    return res.status(400).json({ error: 'login_id and password are required' });

  try {
    const result = await pool.query(
      'SELECT * FROM users WHERE login_id = $1', [login_id]
    );
    const user = result.rows[0];
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) return res.status(401).json({ error: 'Invalid credentials' });

    const token = jwt.sign(
      { id: user.id, login_id: user.login_id },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );
    res.json({ token, login_id: user.login_id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/auth/logout  (stateless JWT - just acknowledged client-side)
router.post('/logout', (req, res) => {
  res.json({ message: 'Logged out' });
});

// POST /api/auth/register  (utility to create users)
router.post('/register', async (req, res) => {
  const { login_id, password } = req.body;
  if (!login_id || !password)
    return res.status(400).json({ error: 'login_id and password are required' });

  try {
    const password_hash = await bcrypt.hash(password, 12);
    const result = await pool.query(
      'INSERT INTO users (login_id, password_hash) VALUES ($1, $2) RETURNING id, login_id, created_at',
      [login_id, password_hash]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505')
      return res.status(409).json({ error: 'login_id already exists' });
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
