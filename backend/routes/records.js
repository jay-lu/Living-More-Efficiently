const express = require('express');
const pool = require('../db/pool');
const auth = require('../middleware/auth');

const router = express.Router();
router.use(auth);

// GET /api/records?from=YYYY-MM-DD&to=YYYY-MM-DD
router.get('/', async (req, res) => {
  const { from, to } = req.query;
  const userId = req.user.id;

  // Default: from start of current month to today
  const fromDate = from || new Date(new Date().getFullYear(), new Date().getMonth(), 1)
    .toISOString().slice(0, 10);
  const toDate = to || new Date().toISOString().slice(0, 10);

  try {
    const result = await pool.query(
      `SELECT tr.id, tr.minutes, tr.record_date, tr.notes,
              tr.category_id,
              tc.name AS category_name,
              p.id AS parent_id,
              p.name AS parent_name
       FROM time_records tr
       JOIN time_categories tc ON tc.id = tr.category_id
       LEFT JOIN time_categories p ON p.id = tc.parent_id
       WHERE tr.user_id = $1
         AND tr.record_date BETWEEN $2 AND $3
       ORDER BY tr.record_date DESC, tr.created_at DESC`,
      [userId, fromDate, toDate]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/records
router.post('/', async (req, res) => {
  const { category_id, minutes, record_date, notes } = req.body;
  const userId = req.user.id;

  if (!category_id || !minutes || !record_date)
    return res.status(400).json({ error: 'category_id, minutes, record_date are required' });

  try {
    const result = await pool.query(
      `INSERT INTO time_records (user_id, category_id, minutes, record_date, notes)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [userId, category_id, minutes, record_date, notes || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/records/:id
router.put('/:id', async (req, res) => {
  const { category_id, minutes, record_date, notes } = req.body;
  const userId = req.user.id;
  const { id } = req.params;

  try {
    const result = await pool.query(
      `UPDATE time_records
       SET category_id = COALESCE($1, category_id),
           minutes     = COALESCE($2, minutes),
           record_date = COALESCE($3, record_date),
           notes       = $4
       WHERE id = $5 AND user_id = $6 RETURNING *`,
      [category_id, minutes, record_date, notes ?? null, id, userId]
    );
    if (!result.rows.length)
      return res.status(404).json({ error: 'Record not found' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/records/:id
router.delete('/:id', async (req, res) => {
  const userId = req.user.id;
  const { id } = req.params;

  try {
    const result = await pool.query(
      'DELETE FROM time_records WHERE id = $1 AND user_id = $2 RETURNING id',
      [id, userId]
    );
    if (!result.rows.length)
      return res.status(404).json({ error: 'Record not found' });
    res.json({ deleted: id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
