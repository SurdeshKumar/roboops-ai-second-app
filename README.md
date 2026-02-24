# RoboOps AI

**Fleet monitoring and predictive maintenance for warehouse autonomous robots.**

RoboOps AI helps warehouse managers, maintenance engineers, and robotics supervisors monitor robot fleets in real time, view AI-driven failure risk scores, and respond to anomaly alerts—reducing unplanned downtime and delays.

---

## Features

- **Real-time robot telemetry** – Battery, temperature, motor hours, distance, error counts
- **Predictive maintenance** – ML-ready risk scoring engine (0–100%) per robot
- **Anomaly detection** – Behavioral anomaly scoring and alert generation
- **Fleet health dashboard** – Totals, active count, high-risk count, unread alerts, fleet health %
- **Robot management** – Add robots with validated inputs; list and filter
- **User authentication** – JWT-based login/register with role-based access
- **Standalone AI endpoint** – `/api/predict-risk` structured for SageMaker migration
- **Input validation** – Backend (Pydantic) + frontend field-level validation
- **Centralized error handling** – Consistent HTTP status codes, validation error formatting
- **Mobile-responsive UI** – React + Tailwind CSS; fully responsive on all screen sizes
- **Loading states & error feedback** – Skeleton loaders, spinners, retry buttons, error banners

---

## Tech Stack

| Layer      | Technology        |
|-----------|-------------------|
| Frontend  | React 18, Vite, Tailwind CSS 3, React Router |
| Backend   | FastAPI (Python 3.12+) |
| Database  | PostgreSQL (production) / SQLite (local dev) |
| AI        | Modular inference engine with SageMaker-ready provider pattern |
| Deployment| Backend Dockerfile optimized for **AWS App Runner** |

---

## Project Structure

```
Workshop 5/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app, CORS, centralized error handlers
│   │   ├── config.py            # Settings from env
│   │   ├── database.py          # SQLAlchemy engine, session (Postgres + SQLite)
│   │   ├── auth.py              # JWT, password hashing, token validation
│   │   ├── models/
│   │   │   ├── user.py          # User model with roles
│   │   │   └── robot.py         # Robot, RobotTelemetry, AnomalyAlert
│   │   ├── schemas/
│   │   │   ├── user.py          # Input validation: email, password (min 6)
│   │   │   └── robot.py         # Input validation: name, serial, battery 0-100, temp -40–150
│   │   ├── routers/
│   │   │   ├── auth.py          # Register (201), Login (401/403)
│   │   │   ├── robots.py        # CRUD + telemetry (201, 404, 409)
│   │   │   ├── alerts.py        # List + acknowledge
│   │   │   ├── dashboard.py     # Fleet stats
│   │   │   └── predict.py       # POST /api/predict-risk (AI inference)
│   │   └── services/
│   │       └── ai_service.py    # InferenceProvider pattern, LocalInference, SageMaker stub
│   ├── scripts/
│   │   └── seed_demo.py         # Demo user + robots + telemetry
│   ├── requirements.txt
│   ├── Dockerfile               # Optimized for App Runner
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── api/client.ts        # API client with ApiError class, typed endpoints
│   │   ├── components/
│   │   │   ├── Layout.tsx       # Responsive nav with mobile hamburger menu
│   │   │   ├── ProtectedRoute.tsx
│   │   │   ├── DashboardStats.tsx  # Skeleton loading, error states
│   │   │   ├── RobotCard.tsx    # Risk gauge, status pulse, emoji telemetry
│   │   │   ├── AlertList.tsx    # Severity badges, ack spinner, error handling
│   │   │   └── AddRobotForm.tsx # Field-level validation, 2-col responsive grid
│   │   ├── context/AuthContext.tsx
│   │   ├── pages/
│   │   │   ├── Login.tsx        # Spinner, validation, demo hints
│   │   │   ├── Register.tsx     # Field validation (name, email, password min 6)
│   │   │   └── Dashboard.tsx    # Skeleton loaders, error banners, retry buttons
│   │   └── index.css            # Design system: spinner, error-banner, card, btn, etc.
│   ├── package.json
│   ├── vite.config.ts           # Proxy /api → localhost:8080
│   └── tailwind.config.js
├── docker-compose.yml
├── .gitignore
└── README.md
```

---

## Quick Start (Local)

### Prerequisites

- Python 3.12+ (or 3.13), Node.js 18+
- PostgreSQL 16 (or use SQLite for quick local dev)

### 1. Backend

```bash
cd backend
python -m venv .venv

# Windows:
.venv\Scripts\activate
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env    # Edit DATABASE_URL if needed

# For local dev without Postgres, use SQLite:
# DATABASE_URL=sqlite:///./roboops.db

uvicorn app.main:app --reload --port 8080
```

### 2. Seed demo data

```bash
cd backend
python -m scripts.seed_demo
```

Demo login: `admin@roboops.ai` / `admin123`

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

### 4. Access

| Service        | URL                          |
|---------------|------------------------------|
| Frontend App  | http://localhost:5173         |
| Backend API   | http://localhost:8080         |
| API Docs      | http://localhost:8080/api/docs|

---

## Environment Variables

**Backend** (`backend/.env`):

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL or SQLite connection string | `postgresql://roboops:roboops@localhost:5432/roboops` |
| `SECRET_KEY` | JWT signing key (change in production!) | `change-me-...` |
| `CORS_ORIGINS` | Comma-separated frontend origins | `http://localhost:5173` |
| `DEBUG` | Enable debug logging | `false` |

**Frontend** (`frontend/.env.local` for production):

| Variable | Description | Default |
|----------|-------------|---------|
| `VITE_API_URL` | Backend base URL | (empty = use Vite proxy) |

---

## API Overview

| Method | Path | Status | Description |
|--------|------|--------|-------------|
| POST   | `/api/v1/auth/register` | 201 | Register user |
| POST   | `/api/v1/auth/login`    | 200 | Login, returns JWT |
| GET    | `/api/v1/robots`        | 200 | List robots (optional `?status=&zone=`) |
| POST   | `/api/v1/robots`        | 201 | Add robot (auth required) |
| GET    | `/api/v1/robots/{id}`   | 200 | Get robot + latest telemetry & scores |
| PATCH  | `/api/v1/robots/{id}`   | 200 | Update robot |
| POST   | `/api/v1/robots/{id}/telemetry` | 201 | Submit telemetry (auth) |
| GET    | `/api/v1/alerts`        | 200 | List anomaly alerts |
| POST   | `/api/v1/alerts/{id}/acknowledge` | 200 | Acknowledge alert |
| GET    | `/api/v1/dashboard/stats` | 200 | Fleet stats |
| **POST** | **`/api/predict-risk`** | **200** | **AI risk prediction (auth)** |

### Input Validation

- **Robot name**: Required, 1–100 characters
- **Serial number**: Required, unique, alphanumeric + hyphens/underscores
- **Battery level**: 0–100
- **Temperature**: -40°C to 150°C
- **Password**: Minimum 6 characters
- **Email**: Valid email format

All validation errors return HTTP 422 with field-level error details.

---

## AI Architecture

```
┌─────────────────────────────────────────────────────┐
│                    AIService (Facade)                │
│         .predict(TelemetryInput) → RiskPrediction   │
├─────────────────────────────────────────────────────┤
│              InferenceProvider (Interface)           │
├──────────────────────┬──────────────────────────────┤
│  LocalInference      │  SageMakerInference          │
│  (Rule-based)        │  (AWS SageMaker endpoint)    │
│  ✅ Active           │  🔜 Ready to activate        │
└──────────────────────┴──────────────────────────────┘
```

To connect to SageMaker:
1. Train and deploy your model to a SageMaker endpoint
2. Set `SAGEMAKER_ENDPOINT_NAME` in environment
3. Call `AIService.set_provider(SageMakerInferenceProvider("your-endpoint"))`

---

## Deployment (AWS App Runner)

1. **Backend**: Build from `backend/Dockerfile`. Set env vars: `DATABASE_URL`, `SECRET_KEY`, `CORS_ORIGINS`.
2. **Database**: Use Amazon RDS (PostgreSQL).
3. **Frontend**: `npm run build` → deploy `dist/` to S3 + CloudFront or Amplify. Set `VITE_API_URL` before building.

---

## License

MIT (or as required by your institution).
