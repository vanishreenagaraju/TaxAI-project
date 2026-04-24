"""
Auth Controller — business logic for login, signup, logout.
Routes call these functions; controllers call models/services.
"""

from flask import session
from app.models import find_user, create_user, verify_password


def signup_user(email: str, password: str) -> dict:
    """
    Register a new user.
    Returns {'success': True} or {'error': '<message>'}.
    """
    if not email or not password:
        return {"error": "Email and password are required."}
    if find_user(email):
        return {"error": "Account already exists."}
    create_user(email, password)
    return {"success": True}


def login_user(email: str, password: str) -> dict:
    """
    Authenticate a user and set the session.
    Returns {'success': True} or {'error': '<message>'}.
    """
    if not email or not password:
        return {"error": "Email and password are required."}
    user = find_user(email)
    if not user or not verify_password(user, password):
        return {"error": "Invalid email or password. Please check your credentials."}
    session["user"] = email
    return {"success": True}


def logout_user():
    session.pop("user", None)


def is_logged_in() -> bool:
    return "user" in session


def current_user() -> str:
    return session.get("user", "")
