# TaskFlow — Advanced Task Management System

A full-stack web application for managing tasks with priorities, deadlines, categories, and productivity analytics.

**Technology Stack:** React.js · Tailwind CSS · Node.js · Express.js · PostgreSQL · Prisma ORM · JWT

---

## 📁 Project Structure

```
taskflow/
├── backend/                    # Express.js REST API
│   ├── prisma/
│   │   └── schema.prisma       # Database schema (User + Task models)
│   ├── src/
│   │   ├── controllers/        # auth.controller.js, task.controller.js
│   │   ├── middleware/         # auth, validate, error middleware
│   │   ├── routes/             # auth.routes.js, task.routes.js
│   │   ├── app.js              # Express app setup
│   │   ├── index.js            # Server entry point
│   │   └── prismaClient.js     # Prisma singleton
│   ├── .env.example
│   └── package.json
│
└── frontend/                   # React + Vite + Tailwind
    └── src/
        ├── components/         # Navbar, Sidebar, TaskCard, TaskForm, ProtectedRoute
        ├── context/            # AuthContext (login, register, logout)
        ├── pages/              # Login, Register, Dashboard, Tasks, Calendar, Profile
        ├── services/           # api.js (Axios), auth.service.js, task.service.js
        ├── App.jsx             # Routes
        └── main.jsx
```

---

## 🚀 Setup & Installation

### 1. Prerequisites
- Node.js ≥ 18
- PostgreSQL running locally (or use Neon cloud)

### 2. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env — set your DATABASE_URL and JWT_SECRET

# Generate Prisma client & run migrations
npx prisma generate
npx prisma migrate dev --name init

# Start development server
npm run dev
# API available at http://localhost:5000
```

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
# App available at http://localhost:5173
```

---

## 🔌 API Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/auth/register` | Register a new user | No |
| POST | `/api/auth/login` | Authenticate a user | No |
| GET | `/api/auth/me` | Retrieve current user profile | Yes |
| POST | `/api/auth/logout` | End the login session | Yes |
| POST | `/api/tasks` | Create a task | Yes |
| GET | `/api/tasks` | Retrieve current user's tasks | Yes |
| GET | `/api/tasks/stats` | Dashboard statistics | Yes |
| PATCH | `/api/tasks/:id` | Update a task | Yes |
| DELETE | `/api/tasks/:id` | Delete a task | Yes |

**Query params for `GET /api/tasks`:** `search`, `status`, `priority`, `category`, `page`, `limit`

---

## 🗄️ Database Schema

### Users
| Field | Type | Description |
|-------|------|-------------|
| id | String (CUID) | Unique user identifier |
| name | VARCHAR | User's display name |
| email | VARCHAR (unique) | Login email address |
| password | VARCHAR | Hashed password (bcryptjs) |
| createdAt | TIMESTAMP | Account creation time |
| updatedAt | TIMESTAMP | Last update time |

### Tasks
| Field | Type | Description |
|-------|------|-------------|
| id | String (CUID) | Unique task identifier |
| title | VARCHAR | Task title |
| description | TEXT | Optional task details |
| priority | ENUM | LOW, MEDIUM, or HIGH |
| status | ENUM | PENDING, IN_PROGRESS, or COMPLETED |
| category | VARCHAR | Task category |
| dueDate | TIMESTAMP | Optional deadline |
| userId | String | Owner of the task (FK → User) |
| createdAt / updatedAt | TIMESTAMP | Record timestamps |

---

## 🏛️ Architecture

Three-layer architecture (PDF §7):

```
Presentation Layer  →  React components, pages, forms, dashboard
Application Layer   →  Express routes, auth middleware, validation, business logic
Data Layer          →  Prisma ORM + PostgreSQL (users & tasks tables)
```

Data flow:
`User action → React frontend → HTTP request → Express API → auth/validation → Prisma ORM → PostgreSQL → JSON response → React UI update`

---

## 🧪 Testing Strategy (PDF §13)

- Registration accepts valid details and rejects duplicate emails
- Login succeeds with correct credentials, rejects incorrect ones
- Unauthenticated users cannot access protected task endpoints
- Users can create, update, complete and delete their own tasks
- A user cannot view, update or delete another user's tasks
- Invalid priorities, statuses and dates are rejected
- Search and filters return the expected task results
- Interface works on desktop and mobile screens

---

## 🚢 Deployment

| Layer | Platform |
|-------|----------|
| Frontend | Vercel |
| Backend | Render |
| Database | Neon (managed PostgreSQL) |
