"""
Tax Calculation Service — FY 2025-26 (India)
All business logic for computing tax is isolated here so it can be
tested independently of Flask routes.
"""

import json
import os

# ── Slab definitions ──────────────────────────────────────────────────────────

# New Regime slabs (FY 2025-26)
NEW_REGIME_SLABS = [
    (400_000,      0.00),
    (800_000,      0.05),
    (1_200_000,    0.10),
    (1_600_000,    0.15),
    (2_000_000,    0.20),
    (2_400_000,    0.25),
    (float("inf"), 0.30),
]

# Old Regime slabs
OLD_REGIME_SLABS = [
    (250_000,      0.00),
    (500_000,      0.05),
    (1_000_000,    0.20),
    (float("inf"), 0.30),
]


# ── Helpers ───────────────────────────────────────────────────────────────────

def _fmt(n) -> str:
    return f"₹{int(n):,}"


def _apply_slabs(taxable: float, slabs: list) -> float:
    """Generic slab-based tax computation."""
    tax = 0.0
    prev = 0
    for limit, rate in slabs:
        if taxable <= prev:
            break
        chunk = min(taxable, limit) - prev
        tax += chunk * rate
        prev = limit
    return tax


# ── Public calculation functions ──────────────────────────────────────────────

def calculate_new_regime(income: float) -> dict:
    """Compute tax under new regime with standard deduction (FY 2025-26)."""
    std_deduction = 75_000
    taxable = max(0, income - std_deduction)

    # Breakdown per slab
    breakdown = []
    prev = 0
    for limit, rate in NEW_REGIME_SLABS:
        if taxable <= prev:
            break
        chunk = min(taxable, limit) - prev
        slab_tax = chunk * rate
        if chunk > 0:
            breakdown.append({
                "range": f"Up to {_fmt(min(taxable, limit))}",
                "rate": f"{int(rate * 100)}%",
                "tax": round(slab_tax),
            })
        prev = limit

    raw_tax = _apply_slabs(taxable, NEW_REGIME_SLABS)

    # Rebate 87A — up to ₹60,000 for taxable income ≤ ₹12,00,000
    rebate = min(raw_tax, 60_000) if taxable <= 1_200_000 else 0
    after_rebate = max(0, raw_tax - rebate)
    cess = after_rebate * 0.04
    total = after_rebate + cess

    return {
        "gross_income": round(income),
        "standard_deduction": std_deduction,
        "taxable_income": round(taxable),
        "tax_before_rebate": round(raw_tax),
        "rebate_87a": round(rebate),
        "tax_after_rebate": round(after_rebate),
        "health_education_cess": round(cess),
        "total_tax": round(total),
        "effective_rate": round((total / income * 100) if income > 0 else 0, 2),
        "breakdown": breakdown,
    }


def calculate_old_regime(income: float, deductions: float = 0) -> dict:
    """Compute tax under old regime."""
    taxable = max(0, income - deductions)
    raw_tax = _apply_slabs(taxable, OLD_REGIME_SLABS)
    rebate = min(raw_tax, 12_500) if taxable <= 500_000 else 0
    after_rebate = max(0, raw_tax - rebate)
    cess = after_rebate * 0.04
    total = after_rebate + cess

    return {
        "gross_income": round(income),
        "deductions_claimed": round(deductions),
        "taxable_income": round(taxable),
        "total_tax": round(total),
        "effective_rate": round((total / income * 100) if income > 0 else 0, 2),
    }


def estimate_tax_savings(investments: dict) -> float:
    """Estimate tax saved via 80C/80D deductions (old regime at 30%)."""
    sec80c = sum(
        float(investments.get(k, 0))
        for k in ["PPF", "ELSS", "NSC", "Home Loan", "LIC"]
    )
    sec80c = min(sec80c, 150_000)
    sec80d = min(float(investments.get("Health Insurance", 0)), 50_000)
    nps = min(float(investments.get("NPS", 0)), 50_000)
    total_ded = sec80c + sec80d + nps
    # Approximate saving at 30% + 4% cess
    return round(total_ded * 0.312)


def total_investments(investments: dict) -> float:
    return sum(float(v) for v in investments.values() if v)


def get_old_regime_deductions(investments: dict) -> float:
    """Compute deductions to pass into old-regime calculator."""
    total_inv = total_investments(investments)
    return min(total_inv + 75_000, 350_000)
