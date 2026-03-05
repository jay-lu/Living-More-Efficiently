-- LME Time Tracker - PostgreSQL Schema

CREATE TABLE IF NOT EXISTS users (
    id            SERIAL PRIMARY KEY,
    login_id      VARCHAR(100) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS time_categories (
    id         SERIAL PRIMARY KEY,
    name       VARCHAR(100) NOT NULL,
    parent_id  INT REFERENCES time_categories(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (name, parent_id)
);

CREATE TABLE IF NOT EXISTS time_records (
    id          SERIAL PRIMARY KEY,
    user_id     INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category_id INT NOT NULL REFERENCES time_categories(id) ON DELETE RESTRICT,
    minutes     INT NOT NULL CHECK (minutes > 0),
    record_date DATE NOT NULL,
    notes       TEXT,
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_time_records_user_date ON time_records(user_id, record_date DESC);
CREATE INDEX IF NOT EXISTS idx_time_records_category  ON time_records(category_id);

-- Seed top-level categories
INSERT INTO time_categories (name, parent_id) VALUES
    ('Work',      NULL),
    ('Cooking',   NULL),
    ('Cellphone', NULL),
    ('Financial', NULL),
    ('AI',        NULL),
    ('Gardening', NULL)
ON CONFLICT DO NOTHING;

-- Work sub-categories
INSERT INTO time_categories (name, parent_id)
SELECT s.name, tc.id FROM time_categories tc,
  (VALUES ('Normal'),('Extra')) AS s(name)
WHERE tc.name = 'Work' AND tc.parent_id IS NULL ON CONFLICT DO NOTHING;

-- Cellphone sub-categories
INSERT INTO time_categories (name, parent_id)
SELECT s.name, tc.id FROM time_categories tc,
  (VALUES ('Relax'),('Misc')) AS s(name)
WHERE tc.name = 'Cellphone' AND tc.parent_id IS NULL ON CONFLICT DO NOTHING;

-- Financial sub-categories
INSERT INTO time_categories (name, parent_id)
SELECT s.name, tc.id FROM time_categories tc,
  (VALUES ('CNBC'),('Yahoo'),('WSJ'),('FT'),('Others')) AS s(name)
WHERE tc.name = 'Financial' AND tc.parent_id IS NULL ON CONFLICT DO NOTHING;

-- AI sub-categories
INSERT INTO time_categories (name, parent_id)
SELECT s.name, tc.id FROM time_categories tc,
  (VALUES ('Cursor'),('Copilot'),('Claude'),('Other')) AS s(name)
WHERE tc.name = 'AI' AND tc.parent_id IS NULL ON CONFLICT DO NOTHING;

-- Gardening sub-categories
INSERT INTO time_categories (name, parent_id)
SELECT s.name, tc.id FROM time_categories tc,
  (VALUES ('Lawn'),('Tree'),('Vegetable'),('Landscape'),('Water'),('Others')) AS s(name)
WHERE tc.name = 'Gardening' AND tc.parent_id IS NULL ON CONFLICT DO NOTHING;
