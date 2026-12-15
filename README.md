# AI Campus Intelligence

**Tagline:** *Your Campus. Your Learning. Your AI.*  
**Institution:** Rathinam Technical Campus — AI Immersion Project

AI Campus Intelligence is a full-stack 3D glassmorphism AI learning operating system combining a React + TypeScript + Three.js + Framer Motion + Tailwind CSS frontend with a Node.js + Express + Gemini API + Firebase / Persisted Store backend.

---

## Core Modules

1. **Immersive 3D Glassmorphism Landing Page** — Interactive Three.js Neural AI Orb, particle field, mouse-following lighting, floating glass cards, and low-power device optimization.
2. **Student & Admin Authentication** — Registration with Full Name, College Email, Register Number (e.g., `RTC2026BAI558`), Department, Year, and Password, with strict role-based protection (`student` / `admin`) and Firebase Authentication / signed JWT verification.
3. **AI Study Assistant** — Conversational engineering tutor powered by Gemini API with step-by-step explanations, code blocks, follow-up memory, persistent chat history, microphone voice input, and text-to-speech playback.
4. **PDF Intelligence Lab** — Upload study PDFs (`PDF.js` client preview + server-side text extraction) to generate summaries, chapter highlights, key concepts, short notes, definitions, revision questions, and interactive PDF Q&A.
5. **AI Quiz Generator** — Timed MCQ generator from any subject or uploaded PDF, plus faculty-curated campus quizzes, countdown timer, progress bar, scoring, and question-by-question explanations.
6. **Smart Attendance Tracker** — Subject-wise attendance percentage calculator, status indicators (`Safe`, `Borderline`, `Critical`), exact consecutive classes needed to reach target percentage, and explicit separation between manually entered student records and verified institutional ERP records.
7. **AI Career Guidance** — Skill assessment, transparent career readiness score, role recommendations, skill gap analysis, phased learning roadmap, portfolio project ideas, internship preparation, and resume feedback.
8. **Floating 3D Voice AI Assistant** — Always-available floating orb opening a glass voice panel with speech-to-text, text input fallback, spoken AI answers, replay, and mute controls.
9. **Student & Admin Dashboards** — Personalized student analytics with Recharts visualizations, plus a role-protected Admin Command Center to manage users, announcements, academic study materials, campus quizzes, and usage logs.

---

## Project Structure

```text
.
├── .env.example
├── README.md
├── package.json
├── backend/
│   ├── package.json
│   ├── tsconfig.json
│   └── src/
│       ├── config/         # Environment & mode validation
│       ├── middleware/     # Auth & Admin RBAC guards
│       ├── routes/         # Express API routes
│       ├── services/       # Gemini API, PDF.js extractor, Firebase, DB persistence
│       └── server.ts
└── frontend/
    ├── package.json
    ├── vite.config.ts
    ├── public/
    └── src/
        ├── assets/
        ├── components/     # Three.js scenes, GlassCard, Navbar, FloatingVoiceAssistant
        ├── hooks/          # useAuth, useVoice, useDevicePerformance
        ├── pages/          # Landing, Auth, Dashboards, Study, PDF, Quiz, Attendance, Career
        └── services/       # API client & Firebase web client
```

---

## Quick Setup

### 1. Install Dependencies

```bash
npm install
npm --prefix backend install
npm --prefix frontend install
```

### 2. Configure Environment Variables

Copy `.env.example` values into `backend/.env` and (optionally for Firebase web auth) `frontend/.env`.

**Minimum required for live AI (`backend/.env`):**

```env
PORT=5001
FRONTEND_URL=http://localhost:5173
GEMINI_API_KEY=your_google_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash
JWT_SECRET=replace_with_a_strong_random_secret
ADMIN_INVITE_CODE=RTC-ADMIN-2026
```

- **Storage & Auth Modes:**
  - **Firebase Mode:** Provide `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY` (or `GOOGLE_APPLICATION_CREDENTIALS`) in `backend/.env`, and `VITE_FIREBASE_*` in `frontend/.env` to use Firebase Authentication and Cloud Firestore.
  - **Local Persisted Mode:** When Firebase credentials are left blank, the backend automatically persists all users, chats, PDFs, quizzes, attendance, career reports, and admin content to `backend/data/campus_db.json` with `scrypt` password hashing and HMAC-SHA256 JWT tokens.
- **Gemini AI Security:** `GEMINI_API_KEY` is read strictly on the backend and is never exposed to frontend code. If the key is missing, AI endpoints return an explicit configuration error rather than fake hardcoded responses.

### 3. Run Development Servers

```bash
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5001`

### 4. Production Build

```bash
npm run build
npm start
```

### 5. Registering Student & Admin Accounts

- **Student Registration:** Open `/auth?mode=register` and register with your Full Name, College Email, Register Number (e.g., `RTC2026BAI558`), and Password (min 8 chars).
- **Admin Registration:** Select `admin` under Account Role on `/auth?mode=register` and enter the `ADMIN_INVITE_CODE` configured in `backend/.env` (default: `RTC-ADMIN-2026`).
