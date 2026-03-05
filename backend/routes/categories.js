const express = require('express');
const pool = require('../db/pool');
const auth = require('../middleware/auth');

const router = express.Router();
router.use(auth);

// GET /api/categories  â€” flat list with parent info
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT tc.id, tc.name, tc.parent_id, p.name AS parent_name
       FROM time_categories tc
       LEFT JOIN time_categories p ON p.id = tc.parent_id
       ORDER BY COALESCE(p.name, tc.name), tc.parent_id NULLS FIRST, tc.name`
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/categories
router.post('/', async (req, res) => {
  const { name, parent_id } = req.body;
  if (!name) return res.status(400).json({ error: 'name is required' });

  try {
    const result = await pool.query(
      'INSERT INTO time_categories (name, parent_id) VALUES ($1, $2) RETURNING *',
      [name, parent_id || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505')
      return res.status(409).json({ error: 'Category already exists' });
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/categories/:id
router.put('/:id', async (req, res) => {
  const { name, parent_id } = req.body;
  const { id } = req.params;
  if (!name) return res.status(400).json({ error: 'name is required' });

  try {
    const result = await pool.query(
      `UPDATE time_categories SET name = $1, parent_id = $2 WHERE id = $3 RETURNING *`,
      [name, parent_id ?? null, id]
    );
    if (!result.rows.length)
      return res.status(404).json({ error: 'Category not found' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/categories/:id  â€” only if no records reference it
router.delete('/:id', async (req, res) => {
  const { id } = req.params;

  try {
    const check = await pool.query(
      'SELECT COUNT(*) FROM time_records WHERE category_id = $1', [id]
    );
    if (parseInt(check.rows[0].count) > 0)
      return res.status(409).json({ error: 'Cannot delete: category has existing time records' });

    // Also block if it has sub-categories
    const subCheck = await pool.query(
      'SELECT COUNT(*) FROM time_categories WHERE parent_id = $1', [id]
    );
    if (parseInt(subCheck.rows[0].count) > 0)
      return res.status(409).json({ error: 'Cannot delete: category has sub-categories' });

    const result = await pool.query(
      'DELETE FROM time_categories WHERE id = $1 RETURNING id', [id]
    );
    if (!result.rows.length)
      return res.status(404).json({ error: 'Category not found' });
    res.json({ deleted: id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
