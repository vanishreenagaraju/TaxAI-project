"""
run.py — Entry point for the TaxAI Pro Flask backend.

Usage:
    python run.py              # development (debug=True)
    gunicorn "app:create_app()" -b 0.0.0.0:5000  # production (Linux/Mac)
"""

import sys
import os

# Ensure the backend directory is on sys.path so `from app import ...` works
sys.path.insert(0, os.path.dirname(__file__))

from app import create_app

app = create_app()

if __name__ == "__main__":
    # Initialise the FAISS vector DB on startup (best-effort)
    try:
        from vector_db import get_vector_db
        get_vector_db().add_tax_documents()
        print("[INFO] Vector DB initialised")
    except Exception as e:
        print(f"[WARN] Vector DB init skipped: {e}")

    print("[INFO] Starting TaxAI Pro backend on http://localhost:5000")
    app.run(debug=True, port=5000)
