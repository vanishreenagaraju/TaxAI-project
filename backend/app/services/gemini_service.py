"""
Gemini AI Service — wraps Google Generative Language API calls.
All prompt-building and HTTP requests to Gemini live here.
"""

import requests
from app.config import Config


def _gemini_url() -> str:
    model = Config.GOOGLE_MODEL
    return f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"


def call_gemini(prompt: str) -> str:
    """Send a prompt to Gemini and return the text response (or empty string on error)."""
    if not Config.GOOGLE_API_KEY:
        return ""
    payload = {"contents": [{"parts": [{"text": prompt}]}]}
    try:
        r = requests.post(
            _gemini_url(),
            params={"key": Config.GOOGLE_API_KEY},
            json=payload,
            timeout=60,
        )
        if r.status_code == 200:
            return (
                r.json()
                .get("candidates", [{}])[0]
                .get("content", {})
                .get("parts", [{}])[0]
                .get("text", "")
            )
    except Exception as e:
        print(f"[WARN] Gemini request failed: {e}")
    return ""


def build_tax_advice_prompt(income, investments, age, ml_pred, new_tax, old_tax, rag_ctx, fmt) -> str:
    """Construct the structured tax-advice prompt for Gemini."""
    next_income = income * 1.10
    return f"""You are a senior Indian Chartered Accountant specializing in tax optimization.
Provide structured, practical advice for the following taxpayer profile under FY 2025-26.

TAXPAYER PROFILE:
- Annual Income: {fmt(income)}
- Age: {age}
- Investments: {investments}
- ML Income Bracket: {ml_pred.get('bracket', 'Unknown')} (confidence: {ml_pred.get('confidence', 0)}%)
- New Regime Tax: {fmt(new_tax['total_tax'])} (effective rate: {new_tax['effective_rate']}%)
- Old Regime Tax: {fmt(old_tax['total_tax'])} (effective rate: {old_tax['effective_rate']}%)

KNOWLEDGE BASE CONTEXT:
{rag_ctx}

Provide advice in EXACTLY this structure (no markdown symbols like ** or # or *):

TAX CALCULATION SUMMARY
Explain the computed taxes above in simple language. State which regime is better and by how much.

REGIME COMPARISON ANALYSIS
Compare new vs old regime in detail. List pros and cons for this specific income level. Give a clear recommendation.

INVESTMENT PLAN ADVICE
List 5 specific investment recommendations with amounts for this income level. Include PPF, ELSS, NPS, Health Insurance and one other. Explain why each fits their profile.

TAX REDUCTION INVESTMENT SUGGESTIONS
List 5 actionable steps to reduce tax liability with exact rupee amounts and the section under which deduction applies.

NEXT YEAR TAX PREDICTION
Based on 10% income growth (projected income: {fmt(next_income)}), predict FY 2026-27 tax liability and suggest advance planning steps.

Keep language plain and helpful. No asterisks, no hashes, use plain numbered lists."""


def build_chat_prompt(message: str) -> str:
    """Construct the chatbot prompt."""
    return f"""You are a friendly and expert Indian Chartered Accountant AI assistant specializing in Indian Income Tax for FY 2025-26.
Answer the following tax question clearly, accurately and concisely. Keep your answer practical and helpful.
Use plain language — no markdown symbols like ** or # or *.
If the question is not related to Indian taxes, politely redirect to tax topics.

Question: {message}

Provide a clear, helpful answer in 3-6 sentences. Include specific numbers, sections, or limits where relevant."""
