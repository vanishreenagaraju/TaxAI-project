"""
Tax Controller — orchestrates ML prediction, tax calculation, RAG + Gemini AI.
All heavy lifting happens here; the route is just a thin HTTP adapter.
"""

import json
from app.services import (
    calculate_new_regime,
    calculate_old_regime,
    estimate_tax_savings,
    get_old_regime_deductions,
    call_gemini,
    build_tax_advice_prompt,
    build_chat_prompt,
)

# Lazy imports so Flask app can start even without GPU-heavy dependencies
_predictor = None
_vector_db = None


def _get_predictor():
    global _predictor
    if _predictor is None:
        from predictor import get_predictor
        _predictor = get_predictor()
    return _predictor


def _get_vector_db():
    global _vector_db
    if _vector_db is None:
        from vector_db import get_vector_db
        _vector_db = get_vector_db()
    return _vector_db


def _fmt(n) -> str:
    return f"₹{int(n):,}"


def _build_rag_context(income, investments, age) -> str:
    """Retrieve semantically relevant tax knowledge via FAISS/TF-IDF."""
    try:
        return _get_vector_db().retrieve_for_profile(income, investments, age)
    except Exception as e:
        print(f"[RAG] retrieve_for_profile failed ({e}), using basic search")
        try:
            res = _get_vector_db().search_documents(f"tax saving income {income}")
            chunks = res.get("results", []) if isinstance(res, dict) else []
            if not chunks:
                return ""
            lines = ["RETRIEVED TAX KNOWLEDGE:"]
            for i, c in enumerate(chunks[:5], 1):
                lines.append(f"[{i}] {c.get('source', '')}: {c.get('text', '')[:400]}")
            return "\n".join(lines)
        except Exception:
            return ""


def _fallback_advice(income, new_tax, old_tax, old_ded, tax_saved, next_tax, next_income) -> str:
    """Plain-text fallback when Gemini is unavailable."""
    new_better = new_tax["total_tax"] <= old_tax["total_tax"]
    regime_line = (
        f"New Regime saves {_fmt(old_tax['total_tax'] - new_tax['total_tax'])}"
        if new_better
        else f"Old Regime saves {_fmt(new_tax['total_tax'] - old_tax['total_tax'])}"
    )
    return f"""TAX CALCULATION SUMMARY
Your annual income of {_fmt(income)} attracts a tax of {_fmt(new_tax['total_tax'])} under the new regime (effective rate {new_tax['effective_rate']}%). Under the old regime with deductions of {_fmt(old_ded)}, tax would be {_fmt(old_tax['total_tax'])}.

REGIME COMPARISON ANALYSIS
New Regime: {_fmt(new_tax['total_tax'])} tax, simpler compliance, no deductions needed.
Old Regime: {_fmt(old_tax['total_tax'])} tax, requires claiming deductions of {_fmt(old_ded)}.
Recommendation: {regime_line}.

INVESTMENT PLAN ADVICE
1. PPF: Invest up to Rs 1,50,000 annually for guaranteed 7.1% returns and Section 80C benefit.
2. ELSS: Invest Rs 50,000 in tax-saving mutual funds for market-linked growth.
3. NPS: Contribute Rs 50,000 for additional Rs 50,000 deduction under Section 80CCD(1B).
4. Health Insurance: Premium of Rs 25,000 saves Rs 7,800 tax under Section 80D.
5. HRA: If renting, ensure HRA is properly declared to claim full exemption.

TAX REDUCTION INVESTMENT SUGGESTIONS
1. Section 80C: Invest Rs 1,50,000 in PPF/ELSS/NSC to save Rs 46,800 in tax.
2. Section 80D: Health insurance premium up to Rs 50,000 saves Rs 15,600.
3. Section 80CCD(1B): NPS Rs 50,000 saves Rs 15,600 additional.
4. Standard Deduction: Rs 75,000 auto-applied under new regime.
5. HRA Exemption: Claim house rent allowance to reduce taxable salary.

NEXT YEAR TAX PREDICTION
With 10% income growth, projected income is {_fmt(next_income)}.
Projected FY 2026-27 tax: {_fmt(next_tax['total_tax'])} (effective rate: {next_tax['effective_rate']}%).
Action: Start NPS contributions now to offset the expected tax increase."""


# ── Public controller functions ───────────────────────────────────────────────

def get_tax_advice(data: dict, user_email: str) -> dict:
    """Full pipeline: ML → tax calc → RAG → Gemini → response dict."""
    income = float(data.get("income", 0))
    investments = data.get("investments", {})
    age = data.get("age", 30)

    if income <= 0:
        return {"error": "Valid income required"}

    # ML bracket prediction
    ml_pred = _get_predictor().predict_bracket(
        age=age,
        education_num=data.get("education_num", 13),
        hours_per_week=data.get("hours_per_week", 40),
        capital_gain=data.get("capital_gain", 0),
        capital_loss=data.get("capital_loss", 0),
    )

    new_tax = calculate_new_regime(income)
    old_ded = get_old_regime_deductions(investments)
    old_tax = calculate_old_regime(income, old_ded)
    tax_saved = estimate_tax_savings(investments)

    next_income = income * 1.10
    next_tax = calculate_new_regime(next_income)

    rag_ctx = _build_rag_context(income, investments, age)

    prompt = build_tax_advice_prompt(income, investments, age, ml_pred, new_tax, old_tax, rag_ctx, _fmt)
    advice = call_gemini(prompt) or _fallback_advice(income, new_tax, old_tax, old_ded, tax_saved, next_tax, next_income)

    # Persist session to DB (best-effort)
    try:
        from app import get_db, MYSQL_ENABLED
        if MYSQL_ENABLED:
            conn = get_db()
            cur = conn.cursor()
            cur.execute(
                "INSERT INTO tax_sessions (user_email,income,investments,tax_payable,tax_saved,advice) VALUES (%s,%s,%s,%s,%s,%s)",
                (user_email, income, json.dumps(investments), new_tax["total_tax"], tax_saved, advice[:4000]),
            )
            conn.commit()
            cur.close()
            conn.close()
    except Exception:
        pass

    return {
        "advice": advice,
        "new_regime_tax": new_tax,
        "old_regime_tax": old_tax,
        "tax_saved": tax_saved,
        "ml_prediction": ml_pred,
        "next_year": {
            "projected_income": round(next_income),
            "projected_tax": next_tax["total_tax"],
            "growth_rate": "10%",
        },
    }


def calculate_tax_only(data: dict) -> dict:
    """Quick tax calculation without AI advice."""
    income = float(data.get("income", 0))
    if income <= 0:
        return {"error": "Invalid income"}
    investments = data.get("investments", {})
    old_ded = get_old_regime_deductions(investments)
    new_tax = calculate_new_regime(income)
    old_tax = calculate_old_regime(income, old_ded)
    tax_saved = estimate_tax_savings(investments)
    next_income = income * 1.10
    next_tax = calculate_new_regime(next_income)
    return {
        "new_regime": new_tax,
        "old_regime": old_tax,
        "tax_saved": tax_saved,
        "recommendation": "new" if new_tax["total_tax"] <= old_tax["total_tax"] else "old",
        "savings_vs_old": round(old_tax["total_tax"] - new_tax["total_tax"]),
        "next_year": {
            "projected_income": round(next_income),
            "projected_tax": next_tax["total_tax"],
        },
    }


def answer_chat(message: str) -> dict:
    """Chatbot: send tax Q&A to Gemini."""
    prompt = build_chat_prompt(message)
    reply = call_gemini(prompt)
    if not reply:
        reply = "I am unable to process your query right now. Please check your Gemini API key or try again later."
    return {"reply": reply}


def predict_bracket_only(data: dict) -> dict:
    return _get_predictor().predict_bracket(
        age=data.get("age", 30),
        education_num=data.get("education_num", 13),
        hours_per_week=data.get("hours_per_week", 40),
        capital_gain=data.get("capital_gain", 0),
        capital_loss=data.get("capital_loss", 0),
    )


def search_knowledge_base(query: str) -> dict:
    return _get_vector_db().search_documents(query)
