import os
import requests
from functools import wraps
from dotenv import load_dotenv
from flask import (Flask, render_template, request, redirect,
                   url_for, session, flash, jsonify)

load_dotenv()

app = Flask(__name__)
app.secret_key = os.getenv('SECRET_KEY', 'dev-secret-change-me')

BACKEND_URL = os.getenv('BACKEND_URL', 'http://localhost:3001')


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def api(method, path, **kwargs):
    """Call the Node.js backend, automatically injecting the Bearer token."""
    token = session.get('token')
    headers = kwargs.pop('headers', {})
    if token:
        headers['Authorization'] = f'Bearer {token}'
    url = f'{BACKEND_URL}{path}'
    return requests.request(method, url, headers=headers, timeout=10, **kwargs)


def login_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        if 'token' not in session:
            return redirect(url_for('login'))
        return f(*args, **kwargs)
    return decorated


# ---------------------------------------------------------------------------
# Auth routes
# ---------------------------------------------------------------------------

@app.route('/')
def index():
    if 'token' in session:
        return redirect(url_for('dashboard'))
    return redirect(url_for('login'))


@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        login_id = request.form.get('login_id', '').strip()
        password = request.form.get('password', '').strip()
        try:
            resp = api('POST', '/api/auth/login',
                       json={'login_id': login_id, 'password': password})
            if resp.status_code == 200:
                data = resp.json()
                session['token'] = data['token']
                session['login_id'] = data['login_id']
                return redirect(url_for('dashboard'))
            else:
                flash(resp.json().get('error', 'Login failed'), 'danger')
        except requests.exceptions.ConnectionError:
            flash('Cannot reach backend server. Is it running?', 'danger')
    return render_template('login.html')


@app.route('/logout')
def logout():
    session.clear()
    return redirect(url_for('login'))


# ---------------------------------------------------------------------------
# Dashboard
# ---------------------------------------------------------------------------

@app.route('/dashboard')
@login_required
def dashboard():
    from datetime import date
    today = date.today()
    first_of_month = today.replace(day=1).isoformat()

    records_resp = api('GET', f'/api/records?from={first_of_month}&to={today.isoformat()}')
    stats_resp   = api('GET', '/api/stats/monthly')

    records = records_resp.json() if records_resp.status_code == 200 else []
    stats   = stats_resp.json()   if stats_resp.status_code == 200   else []

    return render_template('dashboard.html',
                           records=records,
                           stats=stats,
                           login_id=session.get('login_id'))


# ---------------------------------------------------------------------------
# Manage
# ---------------------------------------------------------------------------

@app.route('/manage')
@login_required
def manage():
    cats_resp = api('GET', '/api/categories')
    categories = cats_resp.json() if cats_resp.status_code == 200 else []
    return render_template('manage.html',
                           categories=categories,
                           login_id=session.get('login_id'))


# Proxy endpoints so the HTML form/JS can talk to the backend via Flask

@app.route('/api/records', methods=['GET', 'POST'])
@login_required
def proxy_records():
    if request.method == 'GET':
        r = api('GET', '/api/records', params=request.args)
    else:
        r = api('POST', '/api/records', json=request.get_json())
    return (r.content, r.status_code, {'Content-Type': 'application/json'})


@app.route('/api/records/<int:rid>', methods=['PUT', 'DELETE'])
@login_required
def proxy_record(rid):
    if request.method == 'PUT':
        r = api('PUT', f'/api/records/{rid}', json=request.get_json())
    else:
        r = api('DELETE', f'/api/records/{rid}')
    return (r.content, r.status_code, {'Content-Type': 'application/json'})


@app.route('/api/categories', methods=['GET', 'POST'])
@login_required
def proxy_categories():
    if request.method == 'GET':
        r = api('GET', '/api/categories')
    else:
        r = api('POST', '/api/categories', json=request.get_json())
    return (r.content, r.status_code, {'Content-Type': 'application/json'})


@app.route('/api/categories/<int:cid>', methods=['PUT', 'DELETE'])
@login_required
def proxy_category(cid):
    if request.method == 'PUT':
        r = api('PUT', f'/api/categories/{cid}', json=request.get_json())
    else:
        r = api('DELETE', f'/api/categories/{cid}')
    return (r.content, r.status_code, {'Content-Type': 'application/json'})


# ---------------------------------------------------------------------------
# Analysis
# ---------------------------------------------------------------------------

@app.route('/analyze')
@login_required
def analyze():
    cats_resp  = api('GET', '/api/categories')
    categories = cats_resp.json() if cats_resp.status_code == 200 else []
    return render_template('analysis.html',
                           categories=categories,
                           login_id=session.get('login_id'))


@app.route('/api/analysis')
@login_required
def proxy_analysis():
    r = api('GET', '/api/analysis', params=request.args)
    return (r.content, r.status_code, {'Content-Type': 'application/json'})


# ---------------------------------------------------------------------------

if __name__ == '__main__':
    app.run(debug=True, port=5000)
