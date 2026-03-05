const express = require('express');
const pool = require('../db/pool');
const auth = require('../middleware/auth');

const router = express.Router();
router.use(auth);

// GET /api/stats/monthly
// Returns minutes per category for current month + prior 2 months
router.get('/monthly', async (req, res) => {
  const userId = req.user.id;

  try {
    const result = await pool.query(
      `SELECT
         DATE_TRUNC('month', tr.record_date) AS month,
         tc.id   AS category_id,
         p.id    AS parent_id,
         COALESCE(p.name, tc.name) AS top_category,
         tc.name AS sub_category,
         SUM(tr.minutes) AS total_minutes
       FROM time_records tr
       JOIN time_categories tc ON tc.id = tr.category_id
       LEFT JOIN time_categories p ON p.id = tc.parent_id
       WHERE tr.user_id = $1
         AND tr.record_date >= DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '2 months'
       GROUP BY 1, 2, 3, 4, 5
       ORDER BY 1 DESC, 4, 5`,
      [userId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
