# GitScope — Instructor Dashboard

A web application that connects to a student team's GitHub repository, ingests Git metadata for a selected sprint window, and visualizes collaboration patterns for the **Team Architecture & Git Hygiene** rubric (20% of each project assignment in CS326).

---

## What it does

- Commit timeline by team member (scatter chart)
- Pull request tracker with flags (missing approval, self-merge, invalid branch, huge PR)
- Review matrix (who reviewed whom)
- Branch compliance table
- Flagged commit messages
- Hygiene findings list with severity levels
- Suggested Git Hygiene Score out of 100
- Student contribution profiles
- CSV export

**This tool does not automatically assign grades.** It provides evidence for the instructor to review alongside the demo and code quality.

---

## Prerequisites

- Node.js v18+
- A GitHub Personal Access Token (classic or fine-grained, `repo` scope for private repos, or none for public)

---

## Setup

```bash
# 1. Clone and enter the directory
cd git-scope

# 2. Install all dependencies
npm run install:all

# 3. Copy .env.example to .env and fill in your token
cp .env.example .env
# Edit .env and set GITHUB_TOKEN=ghp_...

# 4. Run the database migration (creates dev.db)
cd server
DATABASE_URL="file:../dev.db" ./node_modules/.bin/prisma migrate deploy --schema=../prisma/schema.prisma
cd ..
```

---

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `GITHUB_TOKEN` | Recommended | GitHub personal access token. Without it, API rate limits apply (60 req/hour). |
| `DATABASE_URL` | Yes | SQLite file path. Default: `file:../dev.db` |
| `PORT` | No | Backend port. Default: `3001` |

> **Security**: The `GITHUB_TOKEN` is only used server-side and never sent to the browser.

---

## Running locally

```bash
# From git-scope/
npm run dev
```

This starts:
- Backend at `http://localhost:3001`
- Frontend at `http://localhost:5173` (with proxy to backend)

---

## Usage

1. Open `http://localhost:5173`
2. Click **Add Repository** and enter:
   - GitHub owner and repository name
   - Main and dev branch names
   - Sprint name, start and end dates
   - Team member GitHub logins and display names
3. Click **Save & Continue**
4. On the dashboard, click **Refresh Repository Data** to ingest GitHub data
5. View the timeline, PRs, review matrix, findings, and score

---

## API Endpoints

| Method | Path | Description |
|---|---|---|
| GET | `/api/health` | Health check |
| POST | `/api/repositories` | Create/update repository |
| GET | `/api/repositories` | List repositories |
| GET | `/api/repositories/:id` | Get repository |
| PATCH | `/api/repositories/:id` | Update repository |
| POST | `/api/repositories/:id/sprints` | Add sprint |
| GET | `/api/repositories/:id/sprints` | List sprints |
| POST | `/api/repositories/:id/ingest` | Run ingestion |
| GET | `/api/repositories/:id/ingestion-runs` | Ingestion history |
| GET | `/api/repositories/:id/dashboard` | Dashboard summary |
| GET | `/api/repositories/:id/commits` | Raw commits |
| GET | `/api/repositories/:id/pull-requests` | Pull requests |
| GET | `/api/repositories/:id/findings` | Hygiene findings |
| GET | `/api/repositories/:id/students/:login` | Student profile |
| GET | `/api/repositories/:id/export.csv` | CSV export |

---

## Hygiene Score Breakdown

| Category | Points | Rule |
|---|---|---|
| Branch naming | 25 | Branches follow `task/` or `fix/` convention |
| PR workflow | 30 | PRs used; no direct pushes; PRs reviewed before merge |
| Commit messages | 25 | Semantic prefixes; no vague messages |
| Clean code | 20 | No debug artifacts in final state |

---

## Manual QA Script

1. Create a test repository on GitHub with `main` and `dev` branches
2. Create a valid `task/add-feature` branch, commit with `feat: add feature form`, open PR to `dev`, approve from another account, merge
3. Create an invalid branch like `johns-branch`
4. Create a vague commit like `update`
5. Push one commit directly to `dev`
6. In the app, add the repo, add a sprint window, and click **Refresh Repository Data**
7. Confirm the dashboard flags the invalid branch, vague commit, and possible direct push

---

## Running Tests

```bash
cd server
npm test
```

Tests cover: branch naming, semantic commit validation, vague commit detection, hygiene score calculation.
