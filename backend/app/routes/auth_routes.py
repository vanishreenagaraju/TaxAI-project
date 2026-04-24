"""
Auth Routes Blueprint — handles /signup, /login, /logout, /me
"""

from flask import Blueprint, request, jsonify
from app.controllers import signup_user, login_user, logout_user, is_logged_in, current_user

auth_bp = Blueprint("auth", __name__)


@auth_bp.route("/")
def landing():
    return jsonify({"message": "TaxAI Pro API is running", "status": "ok"})


@auth_bp.route("/signup", methods=["GET", "POST", "OPTIONS"])
def signup():
    if request.method in ["GET", "OPTIONS"]:
        return jsonify({"status": "ok"})
    data = request.get_json(force=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = (data.get("password") or "").strip()
    result = signup_user(email, password)
    if result.get("error"):
        return jsonify(result), 400
    return jsonify({"success": True, "message": "Account created. Please sign in."})


@auth_bp.route("/login", methods=["GET", "POST", "OPTIONS"])
def login():
    if request.method in ["GET", "OPTIONS"]:
        return jsonify({"status": "ok"})
    data = request.get_json(force=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = (data.get("password") or "").strip()
    result = login_user(email, password)
    if result.get("error"):
        return jsonify(result), 401
    return jsonify({"success": True, "user": email})


@auth_bp.route("/logout", methods=["GET", "POST", "OPTIONS"])
def logout():
    if request.method in ["GET", "OPTIONS"]:
        return jsonify({"status": "ok"})
    logout_user()
    return jsonify({"success": True})


@auth_bp.route("/me", methods=["GET", "OPTIONS"])
def me():
    if request.method == "OPTIONS":
        return jsonify({"status": "ok"})
    if not is_logged_in():
        return jsonify({"error": "Not authenticated"}), 401
    return jsonify({"user": current_user()})
