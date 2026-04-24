"""
Flask Application Factory
"""

import os
from flask import Flask
from flask_cors import CORS
from app.config import Config

MYSQL_ENABLED = False
MYSQL_CONFIG = {}


def get_db():
    if not MYSQL_ENABLED:
        return None
    import mysql.connector
    return mysql.connector.connect(**MYSQL_CONFIG)


def create_app():
    app = Flask(__name__, instance_relative_config=True)
    app.secret_key = Config.SECRET_KEY
    os.makedirs(app.instance_path, exist_ok=True)

    # Cookie settings — required so the session cookie is sent back to Vite proxy
    app.config["SESSION_COOKIE_SAMESITE"] = "Lax"
    app.config["SESSION_COOKIE_SECURE"]   = False   # True only in HTTPS production

    # CORS — allow Vite dev server to send requests with cookies
    CORS(
        app,
        origins=[Config.FRONTEND_ORIGIN],
        supports_credentials=True,
    )

    # MySQL (optional)
    global MYSQL_ENABLED, MYSQL_CONFIG
    try:
        import mysql.connector
        MYSQL_CONFIG = {
            "host":     Config.MYSQL_HOST,
            "user":     Config.MYSQL_USER,
            "password": Config.MYSQL_PASSWORD,
            "database": Config.MYSQL_DATABASE,
        }
        test = mysql.connector.connect(**MYSQL_CONFIG)
        test.close()
        MYSQL_ENABLED = True
        _init_mysql()
        print("[INFO] MySQL connected successfully")
    except Exception as e:
        print(f"[INFO] MySQL not available ({e}), using JSON file fallback")

    # Register Blueprints
    from app.routes.auth_routes import auth_bp
    from app.routes.tax_routes  import tax_bp

    app.register_blueprint(auth_bp)                   # /, /signup, /login, /logout, /me
    app.register_blueprint(tax_bp, url_prefix="/api") # /api/tax-advice, /api/chat ...

    return app


def _init_mysql():
    conn = get_db()
    if conn is None:
        return
    cur = conn.cursor()
    cur.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INT AUTO_INCREMENT PRIMARY KEY,
            email VARCHAR(255) UNIQUE NOT NULL,
            password VARCHAR(512) NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    """)
    cur.execute("""
        CREATE TABLE IF NOT EXISTS tax_sessions (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_email VARCHAR(255) NOT NULL,
            income DECIMAL(15,2),
            investments JSON,
            tax_payable DECIMAL(15,2),
            tax_saved DECIMAL(15,2),
            advice TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    """)
    conn.commit()
    cur.close()
    conn.close()
