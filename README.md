# 🎌 Gunpla Build Together - Team Task Manager

A full-stack project management tool for Gunpla (Gundam Plastic Model) building teams. Built with React, Express, and PostgreSQL.

## Features

- **Team Management**: Create teams and invite members
- **Project Tracking**: Manage Gunpla build projects with model details
- **Build Stages**: Track progress through standard build stages (Snap Build → Panel Lining → Painting → etc.)
- **Task Management**: Assign tasks with priorities and due dates
- **Dashboard**: Overview of projects, tasks, and team activity

## Tech Stack

- **Frontend**: React + Vite + Tailwind CSS + Lucide Icons
- **Backend**: Express.js + PostgreSQL
- **Authentication**: JWT with HTTP-only cookies
- **Database**: PostgreSQL with `pg` driver

## Project Structure

```
gunpla-team-manager/
├── backend/
│   ├── server.js          # Express server
│   ├── db.js              # PostgreSQL connection
│   ├── init-db.js         # Database initialization
│   ├── seed.js            # Seed data with Gunpla theme
│   └── package.json
└── frontend/
    ├── src/
    │   ├── pages/         # React pages
    │   ├── components/    # Reusable components
    │   └── context/       # Auth context
    └── package.json
```

## Setup Instructions

### 1. Install Dependencies

```bash
cd gunpla-team-manager
npm run install:all
```

### 2. Database Setup

**Option A: Local PostgreSQL**
1. Install PostgreSQL locally
2. Create a database: `gunpla_team_manager`
3. Copy `.env.example` to `.env` and update credentials

**Option B: Neon (Free Cloud PostgreSQL)**
1. Sign up at [neon.tech](https://neon.tech)
2. Create a new project
3. Copy the connection string
4. Set `DATABASE_URL` in `.env`

**Option C: Docker**
```bash
docker run --name gunpla-postgres -e POSTGRES_PASSWORD=password -e POSTGRES_DB=gunpla_team_manager -p 5432:5432 -d postgres
```

### 3. Initialize Database

```bash
cd backend
cp .env.example .env
# Edit .env with your database credentials
node init-db.js
```

### 4. Seed Demo Data

```bash
npm run seed
```

This creates:
- 4 demo users (Amuro, Char, Kira, Domon)
- 2 teams (White Base Builders, Zeon Custom Works)
- 4 Gunpla projects with build stages
- 8 tasks with various priorities

### 5. Run the Application

```bash
# From the root directory
npm run dev
```

This starts both backend (port 5000) and frontend (port 5173).

## Demo Accounts

| Email | Password | Team |
|-------|----------|------|
| amuro@whitebase.com | password123 | White Base Builders |
| char@zeon.com | password123 | Zeon Custom Works |
| kira@archangel.com | password123 | White Base Builders |
| domon@shining.com | password123 | Zeon Custom Works |

## API Endpoints

### Auth
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `POST /api/auth/logout` - Logout
- `GET /api/auth/me` - Get current user

### Teams
- `GET /api/teams` - Get user's teams
- `POST /api/teams` - Create team
- `GET /api/teams/:id/members` - Get team members

### Projects
- `GET /api/projects` - Get all projects
- `GET /api/projects/:id` - Get project details
- `POST /api/projects` - Create project
- `PUT /api/projects/:id` - Update project
- `DELETE /api/projects/:id` - Delete project

### Tasks
- `GET /api/tasks` - Get all tasks
- `POST /api/tasks` - Create task
- `PUT /api/tasks/:id` - Update task
- `DELETE /api/tasks/:id` - Delete task

### Build Stages
- `PATCH /api/build-stages/:id` - Toggle stage completion

### Dashboard
- `GET /api/dashboard` - Get dashboard stats

## Gunpla-Themed Features

- **Build Stages**: Snap Build, Panel Lining, Nub Removal, Seam Line Removal, Priming, Painting, Decals, Weathering, Top Coat, Photography
- **Priority Levels**: Low (HG), Medium (MG), High (PG), Critical (Limited Edition)
- **Sample Projects**: RX-78-2, Freedom Gundam, Sazabi, Zaku II builds

## License

MIT
