"""
TaxAI Pro -- FAISS + Sentence Transformers + RAG Vector Database
================================================================
Full RAG pipeline:
  1. SentenceTransformers encodes tax documents into dense 384-dim embeddings
  2. FAISS IndexFlatIP stores and retrieves by cosine similarity
  3. Retrieved chunks are injected into the Gemini prompt as grounded context
  4. Falls back to TF-IDF (sklearn) if FAISS/SentenceTransformers unavailable
  5. Falls back to keyword JSON search as last resort
"""

import json
import os
import pickle
import numpy as np
from datetime import datetime

# ---------------------------------------------------------------------------
# Backend detection
# ---------------------------------------------------------------------------
FAISS_AVAILABLE   = False
ST_AVAILABLE      = False
SKLEARN_AVAILABLE = False

try:
    import faiss
    FAISS_AVAILABLE = True
    print("[RAG] FAISS loaded successfully")
except ImportError:
    print("[RAG] FAISS not installed -- will use sklearn TF-IDF fallback")

try:
    from sentence_transformers import SentenceTransformer
    ST_AVAILABLE = True
    print("[RAG] SentenceTransformers loaded successfully")
except ImportError:
    print("[RAG] SentenceTransformers not installed -- will use TF-IDF fallback")

try:
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.metrics.pairwise import cosine_similarity
    SKLEARN_AVAILABLE = True
except ImportError:
    pass

EMBEDDING_MODEL  = "all-MiniLM-L6-v2"
FAISS_INDEX_PATH = os.path.join("faiss_index", "tax_index.faiss")
FAISS_META_PATH  = os.path.join("faiss_index", "tax_meta.pkl")
TOP_K = 5


# ---------------------------------------------------------------------------
# Knowledge Base -- rich tax document chunks
# ---------------------------------------------------------------------------
def build_knowledge_base():
    docs = []

    docs.append({
        "id": "new_regime_slabs",
        "source": "New Tax Regime FY 2024-25",
        "tags": ["new regime", "tax slab", "income tax", "2024", "rate"],
        "text": (
            "New Tax Regime Income Tax Slabs for FY 2024-25 (AY 2025-26): "
            "Income up to Rs 3,00,000 -- Nil tax. "
            "Income Rs 3,00,001 to Rs 6,00,000 -- 5% tax. "
            "Income Rs 6,00,001 to Rs 9,00,000 -- 10% tax. "
            "Income Rs 9,00,001 to Rs 12,00,000 -- 15% tax. "
            "Income Rs 12,00,001 to Rs 15,00,000 -- 20% tax. "
            "Income above Rs 15,00,000 -- 30% tax. "
            "Standard deduction of Rs 75,000 applies under the new regime. "
            "Rebate under Section 87A: if net taxable income does not exceed Rs 7,00,000 "
            "the entire tax liability is waived (rebate up to Rs 25,000). "
            "Health and Education Cess of 4% is levied on the tax amount after rebate."
        )
    })

    docs.append({
        "id": "old_regime_slabs",
        "source": "Old Tax Regime FY 2024-25",
        "tags": ["old regime", "tax slab", "deduction", "exemption", "80C"],
        "text": (
            "Old Tax Regime Income Tax Slabs for FY 2024-25: "
            "Income up to Rs 2,50,000 -- Nil tax. "
            "Income Rs 2,50,001 to Rs 5,00,000 -- 5% tax. "
            "Income Rs 5,00,001 to Rs 10,00,000 -- 20% tax. "
            "Income above Rs 10,00,000 -- 30% tax. "
            "Standard deduction of Rs 50,000 applies. "
            "Rebate under Section 87A: if net taxable income does not exceed Rs 5,00,000 "
            "rebate of up to Rs 12,500 is available. "
            "The old regime allows deductions under Chapter VIA: Section 80C up to Rs 1,50,000, "
            "Section 80D health insurance, Section 80CCD(1B) NPS, HRA exemption, LTA, and more. "
            "Health and Education Cess of 4% applies."
        )
    })

    docs.append({
        "id": "section_80c",
        "source": "Section 80C Deductions",
        "tags": ["80C", "PPF", "ELSS", "NSC", "life insurance", "deduction", "investment"],
        "text": (
            "Section 80C of the Income Tax Act allows deductions up to Rs 1,50,000 per year "
            "from taxable income under the old tax regime. "
            "Eligible investments: Public Provident Fund (PPF) -- up to Rs 1,50,000/year, "
            "15-year lock-in, 7.1% tax-free returns. "
            "Equity Linked Savings Scheme (ELSS) -- mutual funds with 3-year lock-in, "
            "market-linked returns of 12-15% historically. "
            "National Savings Certificate (NSC) -- 5-year lock-in, 7.7% interest. "
            "Life Insurance Premium -- for self, spouse, and children. "
            "Home Loan Principal Repayment -- included in 80C limit. "
            "5-year Tax Saving Fixed Deposit -- 6-7.5% interest. "
            "Sukanya Samriddhi Yojana -- for girl child, 8.2% tax-free interest. "
            "Note: Section 80C deductions are NOT available under the new tax regime."
        )
    })

    docs.append({
        "id": "section_80d",
        "source": "Section 80D Health Insurance Deduction",
        "tags": ["80D", "health insurance", "medical", "parents", "deduction"],
        "text": (
            "Section 80D allows deduction on health insurance premiums under the old regime. "
            "For self, spouse, and children below 60 years -- deduction up to Rs 25,000. "
            "For senior citizen self, spouse, or children above 60 years -- up to Rs 50,000. "
            "Additional deduction for parents below 60 years -- up to Rs 25,000. "
            "Additional deduction for senior citizen parents above 60 years -- up to Rs 50,000. "
            "Maximum combined deduction possible: Rs 1,00,000. "
            "Preventive health check-up expenses of up to Rs 5,000 are included within the limit. "
            "This deduction is NOT available under the new tax regime."
        )
    })

    docs.append({
        "id": "section_80ccd",
        "source": "NPS and Section 80CCD Deductions",
        "tags": ["NPS", "80CCD", "pension", "retirement", "80CCD(1B)", "deduction"],
        "text": (
            "National Pension System (NPS) offers significant tax benefits under the old regime. "
            "Section 80CCD(1): Employee contribution to NPS up to 10% of salary is deductible, "
            "included within the overall Rs 1,50,000 limit of Section 80C. "
            "Section 80CCD(1B): An ADDITIONAL deduction of Rs 50,000 is available for NPS contributions "
            "over and above the Rs 1,50,000 limit -- exclusive to NPS. "
            "Section 80CCD(2): Employer contribution to NPS up to 14% of salary is deductible "
            "and is available even under the new regime. "
            "Total maximum NPS deduction possible: Rs 2,00,000 (Rs 1,50,000 under 80C + Rs 50,000 under 80CCD(1B))."
        )
    })

    docs.append({
        "id": "hra_exemption",
        "source": "HRA House Rent Allowance Exemption",
        "tags": ["HRA", "house rent", "rent", "exemption", "metro", "salary"],
        "text": (
            "House Rent Allowance HRA exemption is available under the old tax regime only. "
            "The HRA exemption is the minimum of these three: "
            "1. Actual HRA received from employer. "
            "2. Rent paid minus 10% of basic salary. "
            "3. 50% of basic salary for metro cities (Delhi, Mumbai, Chennai, Kolkata) "
            "or 40% of basic salary for non-metro cities. "
            "To claim HRA: rent receipts are required for rent above Rs 1 lakh per year. "
            "Landlord PAN required if annual rent exceeds Rs 1 lakh. "
            "HRA is not available under the new tax regime."
        )
    })

    docs.append({
        "id": "home_loan",
        "source": "Home Loan Tax Benefits",
        "tags": ["home loan", "housing", "80C", "Section 24", "interest", "principal"],
        "text": (
            "Home loan borrowers get two types of tax benefits under the old regime. "
            "Principal repayment: deductible under Section 80C up to Rs 1,50,000 per year. "
            "Interest paid on home loan: deductible under Section 24(b) up to Rs 2,00,000 per year "
            "for self-occupied property. For let-out property, entire interest is deductible. "
            "For affordable housing (loan sanctioned before March 31, 2022): "
            "additional Rs 1,50,000 deduction on interest under Section 80EEA. "
            "These benefits are NOT available under the new tax regime."
        )
    })

    docs.append({
        "id": "capital_gains",
        "source": "Capital Gains Tax Rules",
        "tags": ["capital gains", "LTCG", "STCG", "equity", "mutual fund", "shares", "property"],
        "text": (
            "Capital gains tax applies to profits from sale of assets under Budget 2024. "
            "Short-Term Capital Gains (STCG) on equity shares and equity mutual funds "
            "held less than 12 months: taxed at 20%. "
            "Long-Term Capital Gains (LTCG) on equity shares and equity mutual funds "
            "held more than 12 months: gains above Rs 1,25,000 taxed at 12.5%. "
            "STCG on debt mutual funds and property: added to income and taxed at slab rate. "
            "LTCG on property held more than 24 months: taxed at 12.5% without indexation. "
            "Section 54 exemption: LTCG on property exempt if proceeds reinvested in "
            "another residential property within 2 years or constructed within 3 years. "
            "Section 54EC: LTCG on property exempt if invested in specified bonds within 6 months."
        )
    })

    docs.append({
        "id": "regime_comparison",
        "source": "New vs Old Regime When to Choose",
        "tags": ["regime comparison", "new regime", "old regime", "which is better", "choose"],
        "text": (
            "Choosing between the new and old tax regime depends on your deductions. "
            "General rule: If total deductions exceed Rs 3,75,000 for income above Rs 15 lakh, "
            "the old regime is typically better. Below this threshold, the new regime saves more. "
            "New regime is better for: salaried individuals with few investments, "
            "those who do not pay rent, those without home loans, "
            "income below Rs 7 lakh -- effectively zero tax due to Rebate 87A. "
            "Old regime is better for: individuals with maximum 80C investments Rs 1.5L, "
            "those paying high rent (HRA exemption is significant), "
            "home loan borrowers (Rs 2L interest deduction), "
            "those contributing to NPS (extra Rs 50,000 deduction under 80CCD(1B)), "
            "individuals with senior citizen parents (80D deduction of Rs 50,000). "
            "Break-even analysis: at Rs 10 lakh income, the new regime saves tax unless "
            "deductions exceed Rs 2.5 lakh."
        )
    })

    docs.append({
        "id": "tax_strategies_high_income",
        "source": "Tax Saving Strategies for High Income above Rs 15 Lakh",
        "tags": ["tax saving", "high income", "strategy", "planning", "15 lakh", "30%"],
        "text": (
            "For taxpayers in the 30% tax bracket with income above Rs 15 lakh, "
            "maximum tax saving under the old regime: "
            "1. Section 80C -- invest full Rs 1,50,000 in ELSS or PPF (saves Rs 46,800). "
            "2. Section 80CCD(1B) -- invest Rs 50,000 in NPS (saves Rs 15,600). "
            "3. Section 80D -- health insurance Rs 25,000 for self + Rs 25,000 for parents (saves Rs 15,600). "
            "4. Section 24(b) -- home loan interest Rs 2,00,000 (saves Rs 62,400). "
            "5. HRA exemption -- if paying rent, claim full eligible HRA. "
            "Total potential tax saving: Rs 1,40,400 or more per year through combined deductions."
        )
    })

    docs.append({
        "id": "tax_strategies_mid_income",
        "source": "Tax Saving for Middle Income Rs 7 Lakh to Rs 15 Lakh",
        "tags": ["tax saving", "middle income", "strategy", "7 lakh", "15 lakh", "planning"],
        "text": (
            "For taxpayers with income between Rs 7 lakh and Rs 15 lakh: "
            "New regime advantage: lower slab rates, standard deduction of Rs 75,000. "
            "At Rs 10 lakh, new regime tax = Rs 54,600 approx. "
            "Old regime strategy to beat new regime: must claim deductions above Rs 2.5 lakh. "
            "Recommended approach: "
            "1. PPF investment Rs 1,50,000 (safe, guaranteed, 7.1% tax-free). "
            "2. Health insurance Rs 25,000 for self and family. "
            "3. NPS Rs 50,000 for additional deduction under 80CCD(1B). "
            "4. Home loan if applicable -- Rs 2,00,000 interest deduction. "
            "If total deductions exceed Rs 2.5 lakh, choose old regime; otherwise new regime."
        )
    })

    docs.append({
        "id": "investment_ppf_elss",
        "source": "PPF vs ELSS Detailed Comparison",
        "tags": ["PPF", "ELSS", "mutual fund", "returns", "lock-in", "risk", "compare"],
        "text": (
            "PPF Public Provident Fund: Government-backed, completely safe. "
            "Interest rate 7.1% per annum compounded annually. "
            "Lock-in period: 15 years, partial withdrawal allowed after 7 years. "
            "Investment limit: Rs 500 to Rs 1,50,000 per year. "
            "Returns and maturity amount fully tax-free (EEE status). "
            "Best for conservative investors, retirement corpus building, guaranteed returns. "
            "ELSS Equity Linked Savings Scheme: Mutual fund investing in equities. "
            "Historical average returns: 12-15% per annum (not guaranteed). "
            "Lock-in period: 3 years -- shortest among 80C instruments. "
            "Tax on returns: LTCG above Rs 1,25,000 taxed at 12.5%. "
            "Best for investors with 5+ year horizon, higher risk tolerance, wealth creation. "
            "Both qualify for Section 80C deduction up to Rs 1,50,000."
        )
    })

    docs.append({
        "id": "budget_2024_changes",
        "source": "Union Budget 2024 Key Tax Changes",
        "tags": ["budget 2024", "changes", "new rules", "LTCG", "STCG", "standard deduction"],
        "text": (
            "Union Budget 2024 introduced these key income tax changes for FY 2024-25: "
            "1. Standard deduction under new regime increased from Rs 50,000 to Rs 75,000. "
            "2. Family pension deduction limit enhanced from Rs 15,000 to Rs 25,000. "
            "3. LTCG tax on equity and equity mutual funds raised from 10% to 12.5%. "
            "4. LTCG exemption limit on equity raised from Rs 1,00,000 to Rs 1,25,000. "
            "5. STCG tax on equity raised from 15% to 20%. "
            "6. Indexation benefit on real estate LTCG removed; flat 12.5% rate applies. "
            "7. Tax slabs under the new regime revised. "
            "8. Employer NPS contribution deduction limit raised from 10% to 14% of salary."
        )
    })

    docs.append({
        "id": "advance_tax",
        "source": "Advance Tax and TDS Rules",
        "tags": ["advance tax", "TDS", "self assessment", "due date", "interest"],
        "text": (
            "Advance tax must be paid if total tax liability exceeds Rs 10,000 in a financial year. "
            "Advance tax schedule: "
            "15 June -- at least 15% of estimated annual tax. "
            "15 September -- at least 45% of estimated annual tax. "
            "15 December -- at least 75% of estimated annual tax. "
            "15 March -- 100% of estimated annual tax. "
            "Interest under Section 234B: 1% per month if advance tax not paid or short-paid. "
            "Interest under Section 234C: 1% per month for deferment of installments. "
            "TDS is deducted by employer monthly based on projected annual income and declared investments."
        )
    })

    docs.append({
        "id": "itr_filing",
        "source": "ITR Filing Deadlines and Forms",
        "tags": ["ITR", "filing", "deadline", "July 31", "return", "income tax return"],
        "text": (
            "Income Tax Return ITR filing for FY 2024-25 (AY 2025-26): "
            "Due date for salaried individuals with no audit: 31 July 2025. "
            "Due date for businesses requiring audit: 31 October 2025. "
            "Belated return: can be filed up to 31 December 2025 with late fee. "
            "Late filing fee: Rs 1,000 if income below Rs 5 lakh; Rs 5,000 otherwise. "
            "ITR Forms: ITR-1 (Sahaj) for salaried with income up to Rs 50 lakh; "
            "ITR-2 for capital gains, multiple house properties; "
            "ITR-3 for business or profession income; "
            "ITR-4 (Sugam) for presumptive taxation. "
            "New regime is the default from FY 2023-24; opt-out required to choose old regime."
        )
    })

    return docs


# ---------------------------------------------------------------------------
# FAISS + SentenceTransformers store
# ---------------------------------------------------------------------------
class FAISSVectorStore:
    """
    RAG store using FAISS IndexFlatIP + SentenceTransformer embeddings.
    Cosine similarity search on L2-normalised 384-dim vectors.
    Index is persisted to disk and reloaded on subsequent runs.
    """

    def __init__(self, index_path=FAISS_INDEX_PATH, meta_path=FAISS_META_PATH):
        self.index_path = index_path
        self.meta_path  = meta_path
        self.index      = None
        self.documents  = []
        self.encoder    = None
        self._ready     = False

        os.makedirs(os.path.dirname(index_path), exist_ok=True)

        try:
            print(f"[RAG] Loading SentenceTransformer: {EMBEDDING_MODEL}")
            self.encoder = SentenceTransformer(EMBEDDING_MODEL)
            print("[RAG] Encoder ready")
        except Exception as e:
            print(f"[RAG] Encoder load failed: {e}")
            return

        if os.path.exists(index_path) and os.path.exists(meta_path):
            self._load_index()
        else:
            self._build_index()

    def _embed(self, texts):
        vecs = self.encoder.encode(
            texts,
            convert_to_numpy=True,
            show_progress_bar=False,
            normalize_embeddings=True   # L2-norm -> cosine sim = dot product
        )
        return vecs.astype(np.float32)

    def _build_index(self):
        print("[RAG] Building FAISS index from knowledge base...")
        docs  = build_knowledge_base()
        texts = [d["text"] for d in docs]
        vecs  = self._embed(texts)
        dim   = vecs.shape[1]

        self.index = faiss.IndexFlatIP(dim)   # Inner Product = cosine on normalised vecs
        self.index.add(vecs)
        self.documents = docs

        faiss.write_index(self.index, self.index_path)
        with open(self.meta_path, "wb") as f:
            pickle.dump(docs, f)

        self._ready = True
        print(f"[RAG] FAISS index built: {len(docs)} docs, dim={dim}")

    def _load_index(self):
        try:
            self.index = faiss.read_index(self.index_path)
            with open(self.meta_path, "rb") as f:
                self.documents = pickle.load(f)
            self._ready = True
            print(f"[RAG] FAISS index loaded: {len(self.documents)} docs")
        except Exception as e:
            print(f"[RAG] Load failed ({e}), rebuilding...")
            self._build_index()

    def search(self, query, top_k=TOP_K):
        if not self._ready:
            return []
        try:
            q_vec  = self._embed([query])
            scores, indices = self.index.search(q_vec, min(top_k, len(self.documents)))
            results = []
            for score, idx in zip(scores[0], indices[0]):
                if idx < 0:
                    continue
                doc = self.documents[idx]
                results.append({
                    "id":     doc["id"],
                    "source": doc["source"],
                    "text":   doc["text"],
                    "score":  round(float(score), 4)
                })
            return results
        except Exception as e:
            print(f"[RAG] FAISS search error: {e}")
            return []


# ---------------------------------------------------------------------------
# TF-IDF fallback
# ---------------------------------------------------------------------------
class TFIDFStore:
    def __init__(self):
        self.vectorizer = None
        self.matrix     = None
        self.documents  = []
        self._ready     = False
        self._build()

    def _build(self):
        if not SKLEARN_AVAILABLE:
            return
        docs  = build_knowledge_base()
        texts = [d["text"] for d in docs]
        self.vectorizer = TfidfVectorizer(ngram_range=(1, 2), stop_words="english", max_features=10000)
        self.matrix     = self.vectorizer.fit_transform(texts)
        self.documents  = docs
        self._ready     = True
        print(f"[RAG] TF-IDF store: {len(docs)} docs")

    def search(self, query, top_k=TOP_K):
        if not self._ready:
            return []
        try:
            q_vec  = self.vectorizer.transform([query])
            scores = cosine_similarity(q_vec, self.matrix)[0]
            top    = np.argsort(scores)[::-1][:top_k]
            return [{
                "id":     self.documents[i]["id"],
                "source": self.documents[i]["source"],
                "text":   self.documents[i]["text"],
                "score":  round(float(scores[i]), 4)
            } for i in top if scores[i] > 0.01]
        except Exception as e:
            print(f"[RAG] TF-IDF search error: {e}")
            return []


# ---------------------------------------------------------------------------
# Keyword fallback (zero dependencies)
# ---------------------------------------------------------------------------
class KeywordStore:
    def __init__(self):
        self.documents = build_knowledge_base()
        print(f"[RAG] Keyword store: {len(self.documents)} docs")

    def search(self, query, top_k=TOP_K):
        q = query.lower()
        scored = []
        for doc in self.documents:
            score  = sum(1 for t in doc["tags"] if t in q)
            score += sum(1 for w in q.split() if w in doc["text"].lower())
            if score > 0:
                scored.append((score, doc))
        scored.sort(key=lambda x: x[0], reverse=True)
        return [{
            "id":     d["id"],
            "source": d["source"],
            "text":   d["text"],
            "score":  float(s)
        } for s, d in scored[:top_k]]


# ---------------------------------------------------------------------------
# Unified RAG Engine
# ---------------------------------------------------------------------------
class RAGEngine:
    """
    Auto-selects best available backend:
      1. FAISS + SentenceTransformers  (best -- semantic similarity)
      2. TF-IDF sklearn                (good  -- lexical similarity)
      3. Keyword matching              (basic -- no dependencies)
    """

    def __init__(self):
        self.store   = None
        self.backend = "none"

        if FAISS_AVAILABLE and ST_AVAILABLE:
            try:
                self.store   = FAISSVectorStore()
                self.backend = "faiss"
                print("[RAG] Active backend: FAISS + SentenceTransformers")
            except Exception as e:
                print(f"[RAG] FAISS init failed ({e}), falling back")

        if self.store is None and SKLEARN_AVAILABLE:
            try:
                self.store   = TFIDFStore()
                self.backend = "tfidf"
                print("[RAG] Active backend: TF-IDF (sklearn)")
            except Exception as e:
                print(f"[RAG] TF-IDF init failed ({e}), falling back")

        if self.store is None:
            self.store   = KeywordStore()
            self.backend = "keyword"
            print("[RAG] Active backend: keyword fallback")

    def retrieve(self, query, top_k=TOP_K):
        return self.store.search(query, top_k)

    def retrieve_for_profile(self, income, investments, age=30):
        """
        Full RAG context builder for the Gemini prompt.
        Runs multiple targeted queries, de-duplicates, and formats for injection.
        """
        queries = [
            f"income tax saving for annual income {income}",
            f"which tax regime is better for income {income}",
            "Section 80C investment deductions PPF ELSS NPS",
        ]
        for name in list(investments.keys())[:3]:
            queries.append(f"{name} tax benefit deduction")

        if income > 1500000:
            queries.append("tax saving strategies high income above 15 lakh 30 percent bracket")
        elif income > 700000:
            queries.append("tax saving middle income new regime old regime comparison")
        else:
            queries.append("rebate 87A zero tax below 7 lakh")

        if age >= 60:
            queries.append("senior citizen tax benefits higher deduction")

        seen   = set()
        chunks = []
        for q in queries:
            for doc in self.retrieve(q, top_k=3):
                if doc["id"] not in seen:
                    seen.add(doc["id"])
                    chunks.append(doc)

        if not chunks:
            return ""

        lines = ["RETRIEVED TAX KNOWLEDGE (use this to ground your advice):"]
        for i, c in enumerate(chunks[:8], 1):
            lines.append(f"\n[{i}] {c['source']} (score: {c['score']})")
            lines.append(c["text"])
        return "\n".join(lines)

    def search_documents(self, query):
        results = self.retrieve(query)
        return {
            "query":   query,
            "backend": self.backend,
            "count":   len(results),
            "results": results
        }

    def get_info(self):
        return {
            "backend":  self.backend,
            "faiss_available":   FAISS_AVAILABLE,
            "st_available":      ST_AVAILABLE,
            "sklearn_available": SKLEARN_AVAILABLE,
            "document_count":    len(self.store.documents)
        }

    # legacy shim methods used by app.py
    def add_tax_documents(self):
        print(f"[RAG] Knowledge base ready: {self.backend} backend, "
              f"{len(self.store.documents)} documents")
        return True

    def get_collection_info(self):
        return self.get_info()


# ---------------------------------------------------------------------------
# Singleton
# ---------------------------------------------------------------------------
_rag_engine = None

def get_vector_db():
    global _rag_engine
    if _rag_engine is None:
        _rag_engine = RAGEngine()
    return _rag_engine
