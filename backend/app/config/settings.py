"""
Configuration module — loads environment variables via python-dotenv.
All app-wide settings live here so routes/services never call os.getenv directly.
"""

import os
from dotenv import load_dotenv

load_dotenv()  # reads .env from project root


class Config:
    # ── Flask ────────────────────────────────────────────────────────────────
    SECRET_KEY = os.getenv("FLASK_SECRET_KEY", "taxai_pro_secret_2024")
    DEBUG = os.getenv("FLASK_DEBUG", "False").lower() == "true"

    # ── Google Gemini ─────────────────────────────────────────────────────────
    GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY", "")
    GOOGLE_MODEL = os.getenv("GOOGLE_MODEL", "gemini-flash-latest").strip('"')

    # ── MySQL (optional — falls back to JSON file store) ──────────────────────
    MYSQL_HOST = os.getenv("MYSQL_HOST", "localhost")
    MYSQL_USER = os.getenv("MYSQL_USER", "root")
    MYSQL_PASSWORD = os.getenv("MYSQL_PASSWORD", "")
    MYSQL_DATABASE = os.getenv("MYSQL_DATABASE", "taxai_pro")

    # ── SMTP Email ────────────────────────────────────────────────────────────
    SMTP_HOST = os.getenv("SMTP_HOST", "smtp.gmail.com")
    SMTP_PORT = int(os.getenv("SMTP_PORT", "587"))
    SMTP_USER = os.getenv("SMTP_USER", "")
    SMTP_PASS = os.getenv("SMTP_PASS", "")

    # ── Vector DB ─────────────────────────────────────────────────────────────
    VECTOR_DB_BACKEND = os.getenv("VECTOR_DB_BACKEND", "faiss")

    # ── CORS ──────────────────────────────────────────────────────────────────
    # Origin of the Vite dev server; in production set to your deployed URL.
    FRONTEND_ORIGIN = os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")
