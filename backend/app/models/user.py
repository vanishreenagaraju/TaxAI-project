"""
User model — thin abstraction over MySQL (preferred) or JSON flat-file fallback.
Keeps all DB logic out of routes and controllers.
"""

import json
import os
from werkzeug.security import generate_password_hash, check_password_hash

# ── JSON fallback path ────────────────────────────────────────────────────────
_USERS_FILE = os.path.join(os.path.dirname(__file__), "../../instance/users.json")


def _ensure_users_file():
    os.makedirs(os.path.dirname(os.path.abspath(_USERS_FILE)), exist_ok=True)
    if not os.path.exists(_USERS_FILE):
        with open(_USERS_FILE, "w") as f:
            json.dump([], f)


def _load_users():
    _ensure_users_file()
    try:
        with open(_USERS_FILE) as f:
            return json.load(f)
    except Exception:
        return []


def _save_users(users):
    _ensure_users_file()
    tmp = _USERS_FILE + ".tmp"
    with open(tmp, "w") as f:
        json.dump(users, f, indent=2)
    os.replace(tmp, _USERS_FILE)


# ── Public API ────────────────────────────────────────────────────────────────

def find_user(email: str):
    """Return user dict or None — tries MySQL first, falls back to JSON."""
    try:
        from app import get_db, MYSQL_ENABLED  # imported lazily to avoid circular deps
        if MYSQL_ENABLED:
            conn = get_db()
            cur = conn.cursor(dictionary=True)
            cur.execute("SELECT * FROM users WHERE email=%s", (email,))
            row = cur.fetchone()
            cur.close()
            conn.close()
            return row
    except Exception:
        pass
    users = _load_users()
    return next((u for u in users if u.get("email") == email), None)


def create_user(email: str, plain_password: str):
    """Hash password and persist the new user."""
    hashed = generate_password_hash(plain_password)
    try:
        from app import get_db, MYSQL_ENABLED
        if MYSQL_ENABLED:
            conn = get_db()
            cur = conn.cursor()
            cur.execute("INSERT INTO users (email, password) VALUES (%s,%s)", (email, hashed))
            conn.commit()
            cur.close()
            conn.close()
            return
    except Exception:
        pass
    users = _load_users()
    users.append({"email": email, "password": hashed})
    _save_users(users)


def verify_password(user: dict, plain_password: str) -> bool:
    return check_password_hash(user.get("password", ""), plain_password)
