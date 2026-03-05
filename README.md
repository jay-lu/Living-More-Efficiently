# LME Time Tracker

A full-stack web application for tracking how time is spent daily.

## Tech Stack

| Layer    | Technology         |
|----------|--------------------|
| Frontend | Python Flask + Jinja2 + Bootstrap 5 |
| Backend  | Node.js + Express  |
| Database | PostgreSQL         |

## Project Structure

```
Living More Efficiently/
â”œâ”€â”€ frontend/          Python Flask app
â”‚   â”œâ”€â”€ app.py
â”‚   â”œâ”€â”€ templates/     HTML pages (login, dashboard, manage, analysis)
â”‚   â”œâ”€â”€ static/        style.css
â”‚   â””â”€â”€ requirements.txt
â”œâ”€â”€ backend/           Node.js Express API
â”‚   â”œâ”€â”€ index.js
â”‚   â”œâ”€â”€ routes/        auth, records, categories, stats, analysis
â”‚   â”œâ”€â”€ middleware/    JWT auth
â”‚   â”œâ”€â”€ db/            pool.js, schema.sql
â”‚   â””â”€â”€ package.json
â””â”€â”€ README.md
```

## Setup

### 1. PostgreSQL

Create a database and run the schema:

```bash
createdb lme_tracker
psql -d lme_tracker -f backend/db/schema.sql
```

### 2. Backend (Node.js)

```bash
cd backend
copy .env.example .env        # fill in DATABASE_URL and JWT_SECRET
npm install
npm start                     # runs on port 3001
```

### 3. Frontend (Python Flask)

```bash
cd frontend
copy .env.example .env        # set BACKEND_URL and SECRET_KEY
pip install -r requirements.txt
python app.py                 # runs on port 5000
```

Open http://localhost:5000

### 4. Create your first user

While the backend is running, POST to register an account:

```bash
curl -X POST http://localhost:3001/api/auth/register \
  -H "Content-Type: application/json" \
  -d "{\"login_id\": \"yourname\", \"password\": \"yourpassword\"}"
```

## Pages

| Page       | URL           | Description |
|------------|---------------|-------------|
| Login      | /login        | Sign in with login ID and password |
| Dashboard  | /dashboard    | Records this month + 3-month stats + Analyze button |
| Manage     | /manage       | Add/edit/delete records and categories |
| Analysis   | /analyze      | Monthly time % chart for selected categories over date range |

## Default Time Categories

- Work (Normal, Extra)
- Cooking
- Cellphone (Relax, Misc)
- Financial (CNBC, Yahoo, WSJ, FT, Others)
- AI (Cursor, Copilot, Claude, Other)
- Gardening (Lawn, Tree, Vegetable, Landscape, Water, Others)
