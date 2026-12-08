---
title: SkillSync AI Backend
emoji: ⚡
colorFrom: yellow
colorTo: gray
sdk: docker
app_port: 7860
pinned: false
---

# SkillSync — AI Career Assistant

SkillSync is a full-stack AI career assistant that unifies **automated job discovery**, **multi-resume management**, **semantic ATS matching**, **email job alerts**, and **application tracking** in one workspace.

---

## Features

- **Passwordless OTP Authentication:** Sign in with a 6-digit one-time code sent via Gmail SMTP and JWT-protected sessions.
- **Multi-Resume Manager:** Upload multiple `.pdf` / `.docx` resumes, extract text automatically, and switch your active resume in one click.
- **Automated Job Scraper & Email Digest:** Background `APScheduler` pipeline pulls remote tech listings from public RSS feeds (RemoteOK, We Work Remotely, Jobicy) plus built-in seed roles, and emails users with top ATS-matched listings.
- **AI ATS Analyzer (`all-MiniLM-L6-v2`):**
  - **Best Matches (Auto-Ranked):** Batch-scores jobs against your active resume and ranks top matches by semantic similarity, with matched (`✓`) and missing (`+`) skill badges.
  - **Paste External Job:** Paste any job description (from LinkedIn, Naukri, Indeed, or a company career page) for instant ATS scoring and one-click tracking.
  - **Browse All Jobs:** Filter by category (`Python`, `Frontend`, `Backend`, `Fullstack`, `QA`, `DevOps`) or search by title/company.
- **Application Tracker & Dashboard:** Track applications across `Applied`, `Interviewing`, `Offer`, and `Rejected`, record which resume version was used, add notes, and view analytics charts.

---

## Tech Stack

- **Backend:** Python, FastAPI, Motor (Async MongoDB), PyJWT, APScheduler, `sentence-transformers` (`all-MiniLM-L6-v2`), `scikit-learn`, `pdfplumber`, `python-docx`, `feedparser`, `httpx`
- **Frontend:** React 19, Vite, Tailwind CSS v4, React Router, Axios, Recharts, Lucide Icons
- **Database:** MongoDB Atlas

---

## Project Structure

```text
Skillsync/
├── app/
│   ├── main.py              # FastAPI app, CORS, and APScheduler lifespan
│   ├── config.py            # Environment settings (Pydantic)
│   ├── database.py          # MongoDB connection and indexes
│   ├── routes/              # auth, resume, jobs, tracker, guard
│   ├── schemas/             # Pydantic request/response schemas
│   ├── services/            # AI matcher, scraper, parser, email & digest notifications
│   └── utils/               # JWT handler & standard response helper
├── frontend/
│   ├── src/
│   │   ├── api/             # Axios client with JWT interceptor
│   │   ├── components/      # Sidebar, Topbar, StatCard, Loader
│   │   ├── context/         # AuthContext
│   │   ├── pages/           # Landing, Login, VerifyOTP, Dashboard, ResumeManager, Analyzer, Applications, Notifications
│   │   ├── services/        # API service wrappers
│   │   └── utils/           # Date & notification helpers
│   ├── vercel.json          # SPA rewrite rules for Vercel
│   └── public/_redirects    # SPA rewrite rules for Netlify
├── .env.example             # Backend environment variable template
├── frontend/.env.example    # Frontend environment variable template
└── requirements.txt
```

---

## Local Setup

### 1. Clone & configure environment variables

```bash
git clone <your-repo-url>
cd Skillsync
```

Create a `.env` file in the root directory from `.env.example`:

```bash
cp .env.example .env
```

Fill in `MONGO_URI`, `JWT_SECRET`, `GMAIL_USER`, and `GMAIL_APP_PASSWORD` in `.env`.

Create `frontend/.env` from `frontend/.env.example`:

```bash
cp frontend/.env.example frontend/.env
```

### 2. Backend setup & run

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

API docs will be available at `http://localhost:8000/docs`.

### 3. Frontend setup & run

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`).

---

## API Overview

| Group | Endpoints |
|---|---|
| **Health** | `GET /` |
| **Auth** | `POST /auth/request-otp`, `POST /auth/verify-otp` |
| **Resume & ATS** | `POST /resume/upload`, `GET /resume/all`, `PATCH /resume/set-active/{resume_id}`, `GET /resume/current`, `GET /resume/recommendations`, `POST /resume/score-custom`, `GET /resume/score/{job_id}` |
| **Jobs** | `GET /jobs/` |
| **Tracker** | `POST /tracker/add`, `GET /tracker/applications`, `PATCH /tracker/update/{application_id}`, `DELETE /tracker/remove/{application_id}` |

---

## Deployment Notes

- **Backend (Render / Railway / Cloud Run):**
  - Use a **1GB+ RAM** instance so `torch` and `all-MiniLM-L6-v2` load reliably.
  - Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
  - Set `FRONTEND_URL`, `ALLOWED_ORIGINS` (your deployed frontend URL), and `ALLOW_LOCALHOST_CORS=false` alongside your `.env` secrets.
- **Frontend (Vercel / Netlify):**
  - Set the root directory to `frontend`, build command to `npm run build`, and output directory to `dist`.
  - Set `VITE_API_URL` to your deployed backend URL.
