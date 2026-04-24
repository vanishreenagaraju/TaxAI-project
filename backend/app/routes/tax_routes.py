"""
Tax Routes Blueprint — all /api/* endpoints.
Routes are thin: they validate HTTP input, call the controller, return JSON.
"""

from flask import Blueprint, request, jsonify
from app.controllers import (
    get_tax_advice,
    calculate_tax_only,
    answer_chat,
    predict_bracket_only,
    search_knowledge_base,
    is_logged_in,
    current_user,
)
from app.services import send_tax_report

tax_bp = Blueprint("tax", __name__)


def _require_login():
    """Return a 401 response tuple if the user is not logged in, else None."""
    if not is_logged_in():
        return jsonify({"error": "Unauthorized"}), 401
    return None


# ── Health / sample endpoint ──────────────────────────────────────────────────

@tax_bp.route("/data")
def sample_data():
    """
    Sample endpoint demonstrating frontend-backend integration.
    GET /api/data → { message, status }
    """
    return jsonify({
        "message": "TaxAI Pro API is running",
        "status": "healthy",
        "version": "2.0.0",
    })


@tax_bp.route("/health")
def health():
    from app import MYSQL_ENABLED
    return jsonify({"status": "healthy", "mysql": MYSQL_ENABLED})


# ── Tax Advice (RAG + Gemini) ─────────────────────────────────────────────────

@tax_bp.route("/tax-advice", methods=["POST"])
def tax_advice():
    """
    Full AI tax advice pipeline.
    POST /api/tax-advice  body: { income, investments, age, ... }
    Returns: { advice, new_regime_tax, old_regime_tax, tax_saved, ml_prediction, next_year }
    """
    err = _require_login()
    if err:
        return err
    try:
        data = request.get_json(force=True) or {}
        if not data.get("income") or float(data.get("income", 0)) <= 0:
            return jsonify({"error": "Valid income is required"}), 400
        result = get_tax_advice(data, current_user())
        if result.get("error"):
            return jsonify(result), 400
        return jsonify(result)
    except Exception as e:
        print(f"[ERROR] /api/tax-advice: {e}")
        return jsonify({"error": str(e)}), 500


# ── Quick Tax Calculation ─────────────────────────────────────────────────────

@tax_bp.route("/calculate-tax", methods=["POST"])
def calculate_tax():
    """
    Fast tax calculation without AI advice.
    POST /api/calculate-tax  body: { income, investments }
    Returns: { new_regime, old_regime, tax_saved, recommendation, savings_vs_old, next_year }
    """
    try:
        data = request.get_json(force=True) or {}
        result = calculate_tax_only(data)
        if result.get("error"):
            return jsonify(result), 400
        return jsonify(result)
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ── AI Chatbot ────────────────────────────────────────────────────────────────

@tax_bp.route("/chat", methods=["POST"])
def chat():
    """
    Tax Q&A chatbot powered by Gemini.
    POST /api/chat  body: { message }
    Returns: { reply }
    """
    err = _require_login()
    if err:
        return err
    data = request.get_json(force=True) or {}
    message = (data.get("message") or "").strip()
    if not message:
        return jsonify({"error": "Message is required"}), 400
    try:
        return jsonify(answer_chat(message))
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ── ML Bracket Prediction ─────────────────────────────────────────────────────

@tax_bp.route("/predict-bracket", methods=["POST"])
def predict_bracket():
    """
    Predict income bracket using ML model.
    POST /api/predict-bracket  body: { age, education_num, hours_per_week, capital_gain, capital_loss }
    Returns: { bracket, confidence, probability }
    """
    try:
        data = request.get_json(force=True) or {}
        return jsonify(predict_bracket_only(data))
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ── Knowledge Base Search ─────────────────────────────────────────────────────

@tax_bp.route("/search-knowledge-base", methods=["POST"])
def search_kb():
    """
    FAISS semantic search over tax knowledge base.
    POST /api/search-knowledge-base  body: { query }
    Returns: { results: [...] }
    """
    err = _require_login()
    if err:
        return err
    data = request.get_json(force=True) or {}
    query = (data.get("query") or "").strip()
    if not query:
        return jsonify({"error": "Query is required", "results": []}), 400
    try:
        return jsonify(search_knowledge_base(query))
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ── Email Report ──────────────────────────────────────────────────────────────

@tax_bp.route("/send-report", methods=["POST"])
def send_report():
    """
    Send a formatted HTML tax report to an email address.
    POST /api/send-report  body: { to_email, income, advice, new_regime_tax, old_regime_tax, tax_saved }
    Returns: { success: true } or { error: '...' }
    """
    err = _require_login()
    if err:
        return err
    data = request.get_json(force=True) or {}
    to_email = (data.get("to_email") or "").strip()
    if not to_email:
        return jsonify({"error": "Email address is required"}), 400
    try:
        result = send_tax_report(
            to_email=to_email,
            income=data.get("income", 0),
            advice=data.get("advice", ""),
            new_tax=data.get("new_regime_tax", {}),
            old_tax=data.get("old_regime_tax", {}),
            tax_saved=data.get("tax_saved", 0),
        )
        status = 200 if result.get("success") else 400
        return jsonify(result), status
    except Exception as e:
        return jsonify({"error": str(e)}), 500
