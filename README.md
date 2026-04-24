# TaxAI Pro — Refactored Full-Stack Project

AI-powered Indian tax advisor using **React 18 + Vite** (frontend) and
**Flask + Blueprints** (backend), with Gemini AI, FAISS/RAG, and ML prediction.

---

## 📁 Project Structure

```
TaxAI_Pro/
│
├── backend/                        Flask API server
│   ├── run.py                      Entry point  →  python run.py
│   ├── requirements.txt
│   ├── .env                        Your secrets (copy from .env.example)
│   ├── .env.example
│   ├── predictor.py                ML bracket predictor (unchanged)
│   ├── vector_db.py                FAISS/RAG vector DB (unchanged)
│   ├── data/
│   │   ├── tax_brackets.json
│   │   ├── tax_rules.json
│   │   └── investment_schemes.json
│   ├── models/
│   │   ├── tax_bracket_model.pkl
│   │   ├── scaler.pkl
│   │   └── feature_names.pkl
│   ├── faiss_index/
│   └── app/
│       ├── __init__.py             Flask factory + CORS setup
│       ├── config/
│       │   └── settings.py         All env-var config in one place
│       ├── models/
│       │   └── user.py             User DB abstraction (MySQL / JSON fallback)
│       ├── services/
│       │   ├── tax_service.py      Tax calculation engine (pure functions)
│       │   ├── gemini_service.py   Gemini AI API wrapper + prompt builders
│       │   └── email_service.py    SMTP email report sender
│       ├── controllers/
│       │   ├── auth_controller.py  Login / signup / session logic
│       │   └── tax_controller.py   Orchestrates ML + tax calc + RAG + Gemini
│       └── routes/
│           ├── auth_routes.py      Blueprint: /signup /login /logout /me
│           └── tax_routes.py       Blueprint: /api/tax-advice /api/chat …
│
└── frontend/                       Vite + React 18 app
    ├── index.html                  No CDN scripts — Vite bundles everything
    ├── package.json
    ├── vite.config.js              Proxies /api/* to Flask on port 5000
    └── src/
        ├── main.jsx                Single ReactDOM.createRoot entry point
        ├── App.jsx                 React Router + auth guard (PrivateRoute)
        ├── services/
        │   └── api.js              All fetch() calls in one place
        ├── utils/
        │   └── formatters.js       fmt(), parseAdvice(), getHistory(), etc.
        ├── hooks/
        │   └── useTheme.js         Dark/light mode hook (replaces duplicated logic)
        ├── assets/
        │   └── main.css            Original CSS — unchanged, works with Vite
        ├── components/
        │   ├── Navbar/             Shared nav bar (used by Advisor + Dashboard)
        │   ├── InvestmentRow/      Single investment checkbox + amount row
        │   ├── ResultCard/         AI advice section card with copy button
        │   ├── ChatBot/            AI tax chatbot tab
        │   ├── History/            Session history tab
        │   └── EmailModal/         Send report email modal
        └── pages/
            ├── Landing/            Public landing page
            ├── Login/              Login form (JSON API, no hidden form trick)
            ├── Signup/             Registration form
            ├── Advisor/            Main tax advisor (converted from Index.jsx)
            └── Dashboard/          Analytics charts (Chart.js dynamic import)
```

---

## 🚀 Setup & Running

### Prerequisites
- Python 3.9+
- Node.js 18+

---

### 1. Backend (Flask)

```bash
cd TaxAI_Pro/backend

# Create and activate virtual environment
python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env and fill in:
#   GOOGLE_API_KEY  →  your Gemini API key
#   SMTP_USER       →  your Gmail address  (optional, for email reports)
#   SMTP_PASS       →  your Gmail app password (optional)
#   FLASK_SECRET_KEY → any long random string

# Start Flask
python run.py
# → API running at http://localhost:5000
```

---

### 2. Frontend (React + Vite)

```bash
# Open a NEW terminal tab
cd TaxAI_Pro/frontend

# Install dependencies
npm install

# Start Vite dev server
npm run dev
# → App running at http://localhost:5173
```

Open **http://localhost:5173** in your browser.
The Vite proxy automatically forwards all `/api/*` requests to Flask — no CORS issues.

---

### 3. Build for Production

```bash
# Build React app
cd frontend
npm run build          # outputs to frontend/dist/

# Serve the built files from Flask (optional)
# Copy frontend/dist/ into backend/static/ and update Flask to serve index.html
# Or deploy frontend to Vercel/Netlify and backend to Railway/Render
```

---

## 🔌 API Endpoints

| Method | Endpoint                    | Auth | Description                        |
|--------|-----------------------------|------|------------------------------------|
| GET    | `/me`                       | —    | Returns current session user       |
| POST   | `/login`                    | —    | Login → sets session cookie        |
| POST   | `/signup`                   | —    | Register new user                  |
| POST   | `/logout`                   | —    | Clear session                      |
| GET    | `/api/data`                 | —    | Health check / sample endpoint     |
| POST   | `/api/tax-advice`           | ✓    | Full AI advice (Gemini + RAG + ML) |
| POST   | `/api/calculate-tax`        | —    | Quick tax calculation only         |
| POST   | `/api/chat`                 | ✓    | AI chatbot Q&A                     |
| POST   | `/api/predict-bracket`      | —    | ML income bracket prediction       |
| POST   | `/api/search-knowledge-base`| ✓    | FAISS semantic search              |
| POST   | `/api/send-report`          | ✓    | Email the tax report               |

---

## 📦 Dependencies

### Backend
| Package                 | Purpose                                  |
|-------------------------|------------------------------------------|
| Flask                   | Web framework                            |
| flask-cors              | Cross-origin requests (Vite ↔ Flask)     |
| python-dotenv           | Load .env into os.environ                |
| Werkzeug                | Password hashing                         |
| requests                | Gemini API HTTP calls                    |
| scikit-learn + joblib   | ML bracket predictor                     |
| sentence-transformers   | Text embeddings for FAISS                |
| faiss-cpu               | Vector similarity search                 |
| mysql-connector-python  | MySQL support (optional)                 |

### Frontend
| Package            | Purpose                                       |
|--------------------|-----------------------------------------------|
| react + react-dom  | UI framework (v18, with createRoot)           |
| react-router-dom   | Client-side routing with PrivateRoute guard   |
| vite               | Build tool + dev server with proxy            |
| chart.js           | Dashboard charts (dynamically imported)       |
| jspdf              | PDF report export (dynamically imported)      |

---

## 🔄 What Changed and Why

### Backend

| Old (`app.py`)                    | New (modular)                        | Reason                                          |
|-----------------------------------|--------------------------------------|-------------------------------------------------|
| Single 700-line `app.py`          | `config/`, `services/`, `controllers/`, `routes/` | Single Responsibility Principle — each layer has one job |
| `os.getenv()` scattered everywhere| `config/settings.py`                 | One place to see all configuration              |
| Tax math inline in route          | `services/tax_service.py`            | Pure functions — independently testable         |
| Gemini call inline in route       | `services/gemini_service.py`         | Reusable, mockable in tests                     |
| Email code inline in route        | `services/email_service.py`          | Reusable, mockable in tests                     |
| All routes in one file            | `routes/auth_routes.py` + `routes/tax_routes.py` | Flask Blueprints for modularity    |
| No CORS                           | `flask-cors` in `__init__.py`        | Required for Vite dev server ↔ Flask            |
| `render_template()` for every page| Pure JSON API                        | React fully owns UI; Flask is pure API          |

### Frontend

| Old (CDN-based)                   | New (Vite + React 18)                | Reason                                          |
|-----------------------------------|--------------------------------------|-------------------------------------------------|
| `<script src="cdn.react.js">`     | `import React from 'react'`          | Proper modules, tree-shaking, no CDN dependency |
| `ReactDOM.createRoot()` in every JSX file | Single `main.jsx` mount      | One render root — React Router handles navigation |
| `window.TAXAI_USER` global        | `user` prop passed from `App.jsx`    | React state flows down via props — no globals   |
| `fetch('/tax-advice', ...)` inline| `api.taxAdvice(payload)`             | All API calls in `services/api.js`              |
| `window.Chart` CDN                | `import('chart.js/auto')` dynamic    | Lazy-loaded — no CDN, smaller initial bundle    |
| `window.jspdf` CDN                | `import('jspdf')` dynamic            | Same — loaded only when user clicks Export      |
| Theme logic duplicated 5×         | `useTheme()` hook                    | DRY — one hook used across all pages            |
| `fmt()`, `parseAdvice()` duplicated | `utils/formatters.js`              | Shared utilities, easily testable               |
| Auth via hidden form submit        | `api.login()` → JSON → React Router  | Clean SPA navigation, no page reloads           |
