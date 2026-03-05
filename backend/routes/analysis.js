const express = require('express');
const pool = require('../db/pool');
const auth = require('../middleware/auth');

const router = express.Router();
router.use(auth);

// GET /api/analysis?categories=1,3,5&from=YYYY-MM-DD&to=YYYY-MM-DD
// Returns monthly time percentage per selected category within date range (max 2 years)
router.get('/', async (req, res) => {
  const userId = req.user.id;
  const { categories, from, to } = req.query;

  if (!categories || !from || !to)
    return res.status(400).json({ error: 'categories, from, and to are required' });

  const categoryIds = categories.split(',').map(Number).filter(Boolean);
  if (!categoryIds.length)
    return res.status(400).json({ error: 'At least one category is required' });

  // Enforce max 2-year range
  const fromDate = new Date(from);
  const toDate   = new Date(to);
  const diffMs   = toDate - fromDate;
  const twoYearsMs = 2 * 365.25 * 24 * 60 * 60 * 1000;
  if (diffMs > twoYearsMs)
    return res.status(400).json({ error: 'Date range cannot exceed 2 years' });
  if (fromDate > toDate)
    return res.status(400).json({ error: 'from must be before to' });

  try {
    // Monthly totals per category (including sub-categories rolled up to selected category)
    const result = await pool.query(
      `WITH monthly AS (
         SELECT
           DATE_TRUNC('month', tr.record_date)::DATE AS month,
           CASE WHEN tc.parent_id = ANY($3::int[]) THEN tc.parent_id
                WHEN tc.id = ANY($3::int[])        THEN tc.id
                ELSE NULL END AS cat_id,
           SUM(tr.minutes) AS minutes
         FROM time_records tr
         JOIN time_categories tc ON tc.id = tr.category_id
         WHERE tr.user_id = $1
           AND tr.record_date BETWEEN $2::date AND $4::date
           AND (tc.id = ANY($3::int[]) OR tc.parent_id = ANY($3::int[]))
         GROUP BY 1, 2
       ),
       month_totals AS (
         SELECT month, SUM(minutes) AS total_minutes
         FROM monthly GROUP BY month
       )
       SELECT
         m.month,
         m.cat_id AS category_id,
         tc.name  AS category_name,
         m.minutes,
         mt.total_minutes,
         ROUND(m.minutes * 100.0 / NULLIF(mt.total_minutes, 0), 2) AS percentage
       FROM monthly m
       JOIN month_totals mt ON mt.month = m.month
       JOIN time_categories tc ON tc.id = m.cat_id
       WHERE m.cat_id IS NOT NULL
       ORDER BY m.month, tc.name`,
      [userId, from, categoryIds, to]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
