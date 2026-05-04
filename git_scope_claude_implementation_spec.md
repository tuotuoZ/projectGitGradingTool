# Claude Implementation Spec: Git Hygiene & Contribution Visualization Dashboard

**Project name:** GitScope Instructor Dashboard  
**Audience:** Undergraduate web programming instructor / TA team  
**Purpose:** Help instructors quickly inspect team Git collaboration patterns during sprint grading, especially the **Team Architecture & Git Hygiene** portion of the project rubric.

---

## 1. Product Summary

Build a web application that connects to a student team’s GitHub repository, ingests Git metadata for a selected sprint window, and visualizes:

1. **Commit timing and distribution by team member**
2. **Pull request flow, reviews, and merge behavior**
3. **Branch naming and workflow compliance**
4. **Semantic commit-message compliance**
5. **Potential direct pushes to `main` or `dev`**
6. **Clean-code warning signals such as `console.log`, commented-out blocks, and dead/debug files**
7. **Contribution balance and review participation**

This tool should **not automatically assign final grades**. It should provide an instructor-facing evidence dashboard and a suggested Git Hygiene score with explainable flags.

---

## 2. Rubric Alignment

The application should explicitly map its findings to this grading pillar:

> **Team Architecture & Git Hygiene — 20% of each project assignment**

The rubric expects:

| Rubric criterion | App support |
|---|---|
| Feature branches | Detect branch names and PR source branches; flag branches not matching `task/<short-description>` or `fix/<short-description>`. |
| No direct pushes to main | Detect commits appearing on `main` or `dev` without an associated PR, with a warning that detection is approximate for some merge strategies. |
| PR review process | Track whether each PR had at least one reviewer other than the author before merge. Flag self-merged PRs with no teammate approval. |
| Clear commit messages | Validate commit messages against semantic prefixes and length rules. Flag vague messages such as `update`, `fix`, `stuff`, `wip`, `asdf`, `final version`. |
| Clean codebase | Scan final code state and PR file changes for common debugging artifacts. |
| Professional workflow | Show branch lifecycle, PR target branch, PR size, review latency, and whether task branches were deleted after merge where detectable. |

The course workflow standard is:

- No direct pushes to `main`
- Task branches should usually target `dev`
- `dev` merges into `main` at sprint end through a PR
- Task branches use `task/<short-description>`
- Bugfix branches use `fix/<short-description>`
- Commit messages follow `prefix: short description`
- PRs should be reviewed by at least one teammate
- Task branches should be deleted after merge

---

## 3. Recommended Tech Stack

Use a stack that is realistic for an undergraduate web programming context and easy to inspect.

### Frontend

- **React + Vite + TypeScript**
- **Recharts** for charts
- **TanStack Table** or simple custom tables for sortable evidence views
- **Tailwind CSS** for quick, clean styling

### Backend

- **Node.js + Express + TypeScript**
- 4-layer architecture:
  - `routes`
  - `controllers`
  - `services`
  - `repositories`
- Use the project’s **Result pattern** for service and repository responses.

### Database

- **SQLite + Prisma**
- Store cached GitHub data so the dashboard does not refetch everything on every page load.

### GitHub Integration

Use the **GitHub REST API** for MVP because it is easier for students/TAs to debug than GraphQL.

Required environment variables:

```bash
GITHUB_TOKEN=ghp_or_fine_grained_token_here
DATABASE_URL="file:./dev.db"
PORT=3000
```

Important security rule:

- The GitHub token must only be used server-side.
- Never expose the token to the browser.
- Never print the token in logs.
- `.env` must be ignored by Git.

---

## 4. Core GitHub Data to Ingest

The app should support a form where the instructor enters:

```text
Repository owner: e.g., umass-cs-326
Repository name: e.g., team-event-board
Sprint name: e.g., Sprint 2
Sprint start date/time
Sprint end date/time
Main branch name: main
Development branch name: dev
Optional team member mapping:
  GitHub username -> student display name
```

### Required GitHub Data

For each repo and sprint window, ingest:

#### Commits

For each relevant branch:

- SHA
- author GitHub login, if available
- commit author name/email
- committer login, if available
- commit message first line
- timestamp
- branch or branches where discovered
- parent SHAs
- associated PR, if discoverable

#### Branches

- Branch name
- Latest commit SHA
- Whether branch matches course naming convention
- Whether branch is `main`, `dev`, `task/...`, `fix/...`, or other
- Whether merged/deleted, if inferable through PR data

#### Pull Requests

For all PRs in the sprint window, including open, closed, and merged:

- PR number
- title
- author
- state: open/closed/merged
- source branch
- target branch
- created_at
- updated_at
- closed_at
- merged_at
- merged_by
- additions/deletions/changed files, if available
- linked commits
- linked file changes
- review status summary

#### PR Reviews

For each PR:

- reviewer login
- review state: `APPROVED`, `CHANGES_REQUESTED`, `COMMENTED`, etc.
- submitted_at
- whether reviewer is different from PR author
- whether approval occurred before merge

#### PR Files

For each PR:

- file path
- status: added/modified/removed/renamed
- additions
- deletions
- changes
- inferred layer:
  - UI/template/client
  - route/controller
  - service
  - repository
  - model/schema
  - test
  - docs
  - config/tooling

---

## 5. GitHub REST Endpoints for MVP

Implement a `GitHubClient` wrapper around `fetch`.

Use pagination for all list endpoints.

Suggested REST calls:

```text
GET /repos/{owner}/{repo}
GET /repos/{owner}/{repo}/branches
GET /repos/{owner}/{repo}/commits?sha={branch}&since={start}&until={end}&per_page=100
GET /repos/{owner}/{repo}/commits/{commit_sha}/pulls
GET /repos/{owner}/{repo}/pulls?state=all&sort=updated&direction=desc&per_page=100
GET /repos/{owner}/{repo}/pulls/{pull_number}
GET /repos/{owner}/{repo}/pulls/{pull_number}/commits
GET /repos/{owner}/{repo}/pulls/{pull_number}/files
GET /repos/{owner}/{repo}/pulls/{pull_number}/reviews
GET /repos/{owner}/{repo}/git/trees/{branch}?recursive=1
GET /repos/{owner}/{repo}/contents/{path}?ref={branch}
```

Notes:

- Start with REST, not GraphQL.
- Use `per_page=100`.
- Respect GitHub pagination via the `Link` header.
- Queue requests instead of blasting them all concurrently.
- Cache API responses in SQLite with an ingestion timestamp.
- The app should have a manual **Refresh Repository Data** button.

---

## 6. Data Model

Create the following Prisma models. Claude may adjust field names, but the concepts should remain.

```prisma
model Repository {
  id              String   @id @default(cuid())
  owner           String
  name            String
  defaultBranch   String?
  mainBranch      String   @default("main")
  devBranch       String   @default("dev")
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  sprints         Sprint[]
  teamMembers     TeamMember[]
  commits         Commit[]
  pullRequests    PullRequest[]
  branches        Branch[]
  ingestionRuns   IngestionRun[]

  @@unique([owner, name])
}

model Sprint {
  id            String   @id @default(cuid())
  repositoryId  String
  name          String
  startAt       DateTime
  endAt         DateTime

  repository    Repository @relation(fields: [repositoryId], references: [id])

  @@index([repositoryId])
}

model TeamMember {
  id             String   @id @default(cuid())
  repositoryId   String
  githubLogin    String
  displayName    String
  aliasesJson    String?  // optional emails/names for commit author matching

  repository     Repository @relation(fields: [repositoryId], references: [id])

  @@unique([repositoryId, githubLogin])
}

model Branch {
  id             String   @id @default(cuid())
  repositoryId   String
  name           String
  headSha        String?
  branchType     String   // main, dev, task, fix, other
  namingValid    Boolean
  firstSeenAt    DateTime?
  lastSeenAt     DateTime?

  repository     Repository @relation(fields: [repositoryId], references: [id])

  @@unique([repositoryId, name])
}

model Commit {
  id                String   @id @default(cuid())
  repositoryId      String
  sha               String
  message           String
  authorLogin       String?
  authorName        String?
  authorEmail       String?
  committedAt       DateTime
  discoveredBranchesJson String
  semanticValid     Boolean
  vagueMessage      Boolean
  associatedPrNumbersJson String?
  isPossibleDirectPush Boolean @default(false)

  repository        Repository @relation(fields: [repositoryId], references: [id])

  @@unique([repositoryId, sha])
  @@index([repositoryId, committedAt])
  @@index([repositoryId, authorLogin])
}

model PullRequest {
  id                String   @id @default(cuid())
  repositoryId      String
  number            Int
  title             String
  authorLogin       String?
  state             String
  sourceBranch      String
  targetBranch      String
  createdAt         DateTime
  updatedAt         DateTime?
  closedAt          DateTime?
  mergedAt          DateTime?
  mergedByLogin     String?
  additions         Int?
  deletions         Int?
  changedFiles      Int?
  hasExternalApproval Boolean @default(false)
  selfMergedWithoutApproval Boolean @default(false)
  targetValid       Boolean @default(true)
  sourceBranchValid Boolean @default(true)

  repository        Repository @relation(fields: [repositoryId], references: [id])
  reviews           PullRequestReview[]
  files             PullRequestFile[]

  @@unique([repositoryId, number])
  @@index([repositoryId, createdAt])
}

model PullRequestReview {
  id              String   @id @default(cuid())
  pullRequestId   String
  reviewerLogin   String?
  state           String
  submittedAt     DateTime?
  bodySnippet     String?

  pullRequest     PullRequest @relation(fields: [pullRequestId], references: [id])

  @@index([pullRequestId])
}

model PullRequestFile {
  id              String   @id @default(cuid())
  pullRequestId   String
  path            String
  status          String
  additions       Int
  deletions       Int
  changes         Int
  inferredLayer   String

  pullRequest     PullRequest @relation(fields: [pullRequestId], references: [id])

  @@index([pullRequestId])
}

model HygieneFinding {
  id              String   @id @default(cuid())
  repositoryId    String
  sprintId        String?
  severity        String   // info, warning, critical
  category        String   // branch, direct-push, commit-message, review, clean-code
  title           String
  detail          String
  evidenceJson    String
  createdAt       DateTime @default(now())
}

model IngestionRun {
  id              String   @id @default(cuid())
  repositoryId    String
  status          String   // pending, success, failed
  startedAt       DateTime @default(now())
  finishedAt      DateTime?
  message         String?
  rateLimitJson   String?

  repository      Repository @relation(fields: [repositoryId], references: [id])
}
```

---

## 7. Result Pattern

Use a simple `Result` type across services and repositories.

```ts
export type Result<T, E = AppError> =
  | { ok: true; value: T }
  | { ok: false; error: E };

export type AppError = {
  code: string;
  message: string;
  details?: unknown;
};

export const ok = <T>(value: T): Result<T> => ({ ok: true, value });

export const err = <E extends AppError>(error: E): Result<never, E> => ({
  ok: false,
  error,
});
```

Controller rule:

- Controllers convert service `Result` objects into HTTP responses.
- Services should not directly call `res.status(...)`.
- Repositories should not know about HTTP.

---

## 8. Suggested Folder Structure

```text
git-scope/
  package.json
  .env.example
  README.md
  prisma/
    schema.prisma
    seed.ts
  server/
    src/
      app.ts
      server.ts
      config/
        env.ts
      routes/
        repoRoutes.ts
        ingestRoutes.ts
        dashboardRoutes.ts
      controllers/
        repoController.ts
        ingestController.ts
        dashboardController.ts
      services/
        repoService.ts
        githubIngestService.ts
        hygieneAnalysisService.ts
        dashboardService.ts
        cleanCodeScannerService.ts
      repositories/
        repoRepository.ts
        commitRepository.ts
        pullRequestRepository.ts
        branchRepository.ts
        findingRepository.ts
      integrations/
        githubClient.ts
        pagination.ts
      domain/
        result.ts
        types.ts
        scoring.ts
        validators.ts
      tests/
        semanticCommit.test.ts
        branchNaming.test.ts
        hygieneScoring.test.ts
  client/
    src/
      main.tsx
      App.tsx
      api/
        client.ts
      pages/
        RepoSetupPage.tsx
        SprintDashboardPage.tsx
        PullRequestsPage.tsx
        StudentProfilePage.tsx
        FindingsPage.tsx
      components/
        CommitTimelineChart.tsx
        CommitHeatmap.tsx
        PullRequestTracker.tsx
        ReviewMatrix.tsx
        BranchComplianceTable.tsx
        CommitMessageTable.tsx
        HygieneScoreCard.tsx
        FindingBadge.tsx
      types/
        dashboard.ts
```

---

## 9. Internal App API

Create these backend endpoints.

### Repository Setup

```http
POST /api/repositories
GET /api/repositories
GET /api/repositories/:repoId
PATCH /api/repositories/:repoId
```

`POST /api/repositories` body:

```json
{
  "owner": "umass-cs-326",
  "name": "team-event-board",
  "mainBranch": "main",
  "devBranch": "dev",
  "teamMembers": [
    { "githubLogin": "studentA", "displayName": "Student A" },
    { "githubLogin": "studentB", "displayName": "Student B" }
  ]
}
```

### Sprint Setup

```http
POST /api/repositories/:repoId/sprints
GET /api/repositories/:repoId/sprints
```

### Ingestion

```http
POST /api/repositories/:repoId/ingest
GET /api/repositories/:repoId/ingestion-runs
```

`POST /ingest` body:

```json
{
  "sprintId": "optional-sprint-id",
  "refreshMode": "incremental"
}
```

Accepted `refreshMode` values:

- `incremental`
- `full`

### Dashboard

```http
GET /api/repositories/:repoId/dashboard?sprintId=...
GET /api/repositories/:repoId/commits?sprintId=...
GET /api/repositories/:repoId/pull-requests?sprintId=...
GET /api/repositories/:repoId/findings?sprintId=...
GET /api/repositories/:repoId/students/:githubLogin?sprintId=...
GET /api/repositories/:repoId/export.csv?sprintId=...
GET /api/repositories/:repoId/export.json?sprintId=...
```

---

## 10. Visualizations

### 10.1 Commit Timeline by Person

Primary required chart.

Display:

- x-axis: time
- y-axis: team member
- one dot per commit
- tooltip:
  - commit message
  - SHA short hash
  - author
  - branch
  - PR number, if associated
  - semantic message valid/invalid
- controls:
  - filter by sprint
  - filter by branch
  - filter by author
  - show only invalid commits
  - show only possible direct pushes

Implementation:

- Use `ScatterChart` in Recharts.
- Convert author logins to y-axis categories.
- Use shape or icon differences for:
  - normal commit
  - invalid commit message
  - possible direct push
  - merge commit

### 10.2 Commit Heatmap

Show each student’s commit frequency by day or class session.

Purpose:

- Identify all work dumped at the deadline.
- Identify whether each student committed during sprint development time.
- Avoid using this as a simple “more commits = better” metric.

### 10.3 Pull Request Tracker

A table/card view for PRs.

Columns:

- PR number
- title
- author
- source branch
- target branch
- created
- merged
- review status
- number of commits
- changed files
- additions/deletions
- flags

Flags:

- source branch name invalid
- target branch should have been `dev`
- no teammate approval
- self-merged without approval
- huge PR
- PR created very late
- PR merged after deadline
- PR from `dev` to `main` is allowed only as sprint integration PR

### 10.4 Review Matrix

Rows: PR authors  
Columns: reviewers  
Cell: number of reviews / approvals

This helps identify:

- One person doing all the reviewing
- Students who never review teammates
- Self-review patterns
- Teams that merge without meaningful review

### 10.5 Branch Compliance Table

Show:

- branch name
- inferred type
- naming valid?
- last commit SHA
- related PR
- merged?
- deleted?

Flag:

- branches named `johns-branch`, `test`, `my-stuff`, `final`, etc.
- feature branches without `task/`
- bug branches without `fix/`
- branches that appear too broad, such as `task/add-workout`, when the PR touches every layer

### 10.6 Student Contribution Profile

For each student:

- commits over time
- semantic commit compliance rate
- PRs opened
- PRs reviewed
- PRs merged
- average PR size
- layers touched
- direct-push warnings
- clean-code findings connected to their PRs
- evidence list for instructor review

Important:

- Do not grade only by commit count or lines changed.
- Include a note that contribution quantity is contextual and should be combined with demo, code quality, and team evidence.

---

## 11. Hygiene Rules and Scoring

The app should compute a suggested **Git Hygiene Score out of 100** for a sprint. This is a diagnostic score for the 20% Git Hygiene rubric, not the final assignment grade.

### Suggested Scoring Breakdown

| Category | Points | Rule |
|---|---:|---|
| Branch naming and task scoping | 25 | Branches and PR sources follow `task/` or `fix/` naming. |
| PR workflow and no direct pushes | 30 | Work goes through PRs; no suspicious direct pushes to `main`; task PRs target `dev`; sprint PR merges `dev` to `main`. |
| Commit-message quality | 25 | Commit messages use semantic prefixes and are descriptive. |
| Clean-code signals | 20 | No obvious debug artifacts or dead/commented-out code in final sprint state. |

### Branch Naming Rule

```ts
const taskBranch = /^task\/[a-z0-9]+(-[a-z0-9]+)*$/;
const fixBranch = /^fix\/[a-z0-9]+(-[a-z0-9]+)*$/;
const allowedStableBranches = new Set(["main", "dev"]);
```

Valid examples:

```text
task/add-workout-form
task/add-workout-route
task/prisma-entry-schema
fix/search-crash-empty-query
```

Invalid examples:

```text
johns-branch
task/my-stuff
test
wip
task/add workout form
Task/Add-Workout
```

### Semantic Commit Rule

Allowed prefixes:

```text
feat:
fix:
style:
refactor:
test:
docs:
chore:
```

Validation:

```ts
const semanticCommitRegex =
  /^(feat|fix|style|refactor|test|docs|chore): [a-z0-9].{4,69}$/i;
```

Additional warnings:

```ts
const vagueMessages = [
  "update",
  "updates",
  "fix",
  "fixed",
  "stuff",
  "things",
  "wip",
  "asdf",
  "final",
  "final version",
  "changes",
  "more changes",
  "test"
];
```

Rules:

- First line should be under 72 characters.
- Must have a valid prefix.
- Description should not be vague.
- Merge commits can be excluded from semantic-message scoring or scored separately.

### PR Review Rule

For each merged PR:

- Good: at least one review with `state === "APPROVED"` from someone other than the PR author before `merged_at`.
- Warning: comments only, no approval.
- Critical: merged by the author with no teammate approval.
- Warning: task PR targets `main` instead of `dev`.
- Good exception: end-of-sprint PR from `dev` to `main`.

### Direct Push Detection Rule

Detection is approximate, but useful.

Flag a commit as a possible direct push if:

- It appears on `main` during the sprint window.
- It is not associated with any PR through the commit-to-PR endpoint.
- It is not a merge commit from a valid `dev` to `main` PR.
- It was not part of a known PR’s commit list.

Also flag possible direct pushes to `dev` if:

- A commit appears on `dev`.
- It is not associated with a PR from a task/fix branch.
- The author is not a bot.
- The commit timestamp falls inside the sprint window.

Display the warning as:

> “Possible direct push detected. Please verify in GitHub before grading.”

Do not claim certainty unless the evidence is conclusive.

### Clean-Code Scanner Rules

Scan TypeScript, JavaScript, JSX, TSX, EJS, HTML, CSS, and Prisma files.

Ignore:

```text
node_modules/
dist/
build/
coverage/
.git/
.env
package-lock.json
pnpm-lock.yaml
```

Warning patterns:

```text
console.log(
console.debug(
debugger;
TODO delete
temporary
temp fix
dead code
commented-out code blocks larger than 8 lines
```

Important:

- `console.error` may be acceptable in backend error handling. Do not flag it by default.
- `TODO` alone should be informational, not critical.
- Commented-out code detection should be heuristic and reviewed by instructor.

---

## 12. Dashboard Summary Shape

`GET /dashboard` should return a shape like this:

```ts
export type DashboardSummary = {
  repository: {
    id: string;
    owner: string;
    name: string;
  };
  sprint: {
    id: string;
    name: string;
    startAt: string;
    endAt: string;
  };
  score: {
    total: number;
    branch: number;
    workflow: number;
    commitMessages: number;
    cleanCode: number;
  };
  totals: {
    commits: number;
    pullRequests: number;
    mergedPullRequests: number;
    reviews: number;
    findings: number;
  };
  byStudent: Array<{
    githubLogin: string;
    displayName: string;
    commits: number;
    validCommitMessages: number;
    invalidCommitMessages: number;
    prsOpened: number;
    prsReviewed: number;
    approvalsGiven: number;
    possibleDirectPushes: number;
    cleanCodeWarnings: number;
  }>;
  commitTimeline: Array<{
    sha: string;
    shortSha: string;
    authorLogin: string | null;
    authorDisplayName: string;
    committedAt: string;
    message: string;
    branchNames: string[];
    semanticValid: boolean;
    possibleDirectPush: boolean;
    prNumbers: number[];
  }>;
  pullRequests: Array<{
    number: number;
    title: string;
    authorLogin: string | null;
    sourceBranch: string;
    targetBranch: string;
    state: string;
    mergedAt: string | null;
    hasExternalApproval: boolean;
    selfMergedWithoutApproval: boolean;
    flags: string[];
  }>;
  findings: Array<{
    severity: "info" | "warning" | "critical";
    category: string;
    title: string;
    detail: string;
    evidence: unknown;
  }>;
};
```

---

## 13. UI Pages

### 13.1 Repo Setup Page

Purpose: Let instructor add a repo and sprint window.

Fields:

- owner
- repo
- main branch
- dev branch
- sprint name
- sprint start
- sprint end
- team member GitHub usernames and display names

Actions:

- Save repository
- Save sprint
- Run ingestion

### 13.2 Dashboard Page

Top cards:

- Git Hygiene Score
- Commits
- PRs
- Review compliance
- Possible direct pushes
- Invalid commit messages
- Clean-code warnings

Main sections:

1. Commit timeline chart
2. Pull request tracker
3. Review matrix
4. Branch compliance table
5. Findings list

### 13.3 Pull Requests Page

Detailed table with filters:

- author
- target branch
- merged/unmerged
- missing approval
- invalid source branch
- large PR
- late PR

### 13.4 Student Profile Page

Instructor can click a student to see:

- individual timeline
- commits
- PRs opened
- PRs reviewed
- commit-message quality
- files/layers touched
- warnings connected to this student

### 13.5 Findings Page

Evidence-first grading view.

Each finding should include:

- severity
- rubric category
- plain-English explanation
- linked evidence
- recommendation for instructor
- “mark as reviewed” local UI state

---

## 14. Feature Ideas Beyond the Basic Requirements

Implement the MVP first. Then add these as stretch features.

### A. Sprint Deadline Overlay

Draw vertical lines on the commit timeline for:

- sprint start
- class sessions
- Thursday 11:59 PM deadline
- Friday lab/demo

This helps show whether students committed throughout the sprint or dumped work at the end.

### B. PR Size Risk Detector

Flag PRs that are too large to review well:

- more than 500 changed lines
- more than 10 changed files
- touches UI, route, service, repo, and schema all in one PR

This supports the course expectation that tasks should be small and layer-focused.

### C. Layer Coverage Analysis

Infer which architectural layers each PR touches:

- `views/`, `templates/`, `client/`, `components/` → UI
- `routes/` → route
- `controllers/` → controller
- `services/` → service
- `repositories/` → repository
- `models/`, `prisma/` → model/schema
- `tests/`, `*.test.ts` → tests

Flag “entire feature in one branch” if one PR touches 4+ layers and has a broad branch name.

### D. Team Review Balance

Show whether review work is distributed:

- each student should review at least one teammate PR
- detect one student approving everything
- detect no review culture

### E. Merge Timing

Show:

- PR open duration
- review latency
- merge after deadline
- many commits after review approval

### F. Demo Evidence Export

Generate an instructor report:

- CSV export
- JSON export
- printable HTML report
- one-page team summary

### G. GitHub Classroom Batch Mode

Allow instructor to import multiple repos at once:

```csv
teamName,owner,repo
Team 1,studentA,team-event-board
Team 2,studentB,team-memory-wall
```

Then show a course-wide dashboard sorted by risk flags.

### H. Natural-Language Grading Notes

Generate draft feedback such as:

```text
Your team used task branches consistently, but several PRs were merged by their own authors without teammate approval. Commit messages were mostly semantic, with a few vague messages such as "update" and "fix". For the next sprint, make sure every PR has at least one teammate review before merging.
```

This should be editable by the instructor.

### I. Code Ownership Map

Visualize which layers each student contributed to. Useful for detecting:

- one student doing all backend work
- one student only changing CSS
- missing tests
- uneven ownership

### J. Student-Facing Reflection View

Optional view that can be shared with teams:

- What went well
- What to improve next sprint
- Concrete examples from their Git history
- No private grading score shown unless instructor chooses to reveal it

---

## 15. Implementation Milestones for Claude Code

### Milestone 0 — Project Scaffold

Create:

- Vite React frontend
- Express TypeScript backend
- Prisma SQLite setup
- shared Result pattern
- `.env.example`
- README with setup steps

Acceptance:

- `npm install`
- `npm run dev`
- frontend loads
- backend health endpoint works
- Prisma migration runs

### Milestone 1 — GitHub Client and Ingestion

Implement:

- GitHub REST client
- pagination helper
- repository setup endpoint
- sprint setup endpoint
- ingest endpoint
- store commits, branches, PRs, PR files, PR reviews

Acceptance:

- Instructor can enter owner/repo and sprint dates.
- App fetches data using `GITHUB_TOKEN`.
- Data is cached in SQLite.
- Re-running ingestion updates existing records instead of duplicating them.

### Milestone 2 — Hygiene Analysis

Implement:

- branch naming validator
- semantic commit validator
- vague commit detector
- PR review compliance checker
- possible direct push detector
- clean-code scanner
- scoring function

Acceptance:

- Dashboard API returns score and findings.
- Unit tests cover valid and invalid branch names.
- Unit tests cover valid and invalid commit messages.
- Unit tests cover PR self-merge without approval.

### Milestone 3 — Core Dashboard UI

Implement:

- dashboard summary cards
- commit timeline scatter plot
- PR tracker table
- branch compliance table
- findings list

Acceptance:

- Instructor can inspect one repo and one sprint.
- Charts and tables load from backend API.
- Filters work for author, branch, and finding category.

### Milestone 4 — Student Profiles and Review Matrix

Implement:

- student profile page
- review matrix
- layer coverage display
- contribution balance table

Acceptance:

- Clicking a student opens individual evidence.
- Review matrix correctly counts approvals and comments.
- Layer coverage is inferred from PR files.

### Milestone 5 — Export and Polish

Implement:

- CSV export
- JSON export
- print-friendly report page
- loading states
- error states
- rate-limit warning display
- README screenshots or example workflow

Acceptance:

- Instructor can export evidence for grading notes.
- App handles GitHub API failures gracefully.
- No token leaks to the frontend.

---

## 16. Testing Requirements

### Unit Tests

Add tests for:

- branch naming
- semantic commit validation
- vague commit detection
- score calculation
- direct-push detection using mocked data
- layer inference from file paths
- clean-code scanner patterns

### Integration Tests

Add tests for:

- repository creation
- sprint creation
- ingestion using mocked GitHub responses
- dashboard summary generation

### Manual QA Script

Use this script in README:

```text
1. Create a test repository on GitHub.
2. Add main and dev branches.
3. Create a valid task branch, commit with semantic messages, open PR to dev, approve from another account, merge.
4. Create one invalid branch such as johns-branch.
5. Create one vague commit message such as "update".
6. Push one commit directly to dev or main in the test repo.
7. Run ingestion.
8. Confirm the dashboard flags the invalid branch, vague commit, and possible direct push.
```

---

## 17. UX Requirements

Use a clean instructor-dashboard style.

### Design Principles

- Evidence-first, not punishment-first.
- Every warning must show supporting evidence.
- Use plain-English labels.
- Do not overemphasize lines of code.
- Make it easy to export grading notes.

### Severity Colors

Use consistent severity levels:

- Info: neutral
- Warning: needs instructor attention
- Critical: likely rubric violation

### Copy Examples

For invalid branch:

```text
Branch name does not follow course convention.
Expected task/<short-description> or fix/<short-description>.
Found: johns-branch
```

For self-merged PR:

```text
This PR appears to have been merged by its author without a teammate approval.
Course workflow expects at least one teammate review before merge.
```

For possible direct push:

```text
This commit appears on main/dev without a linked pull request.
This may indicate a direct push. Verify in GitHub before deducting points.
```

---

## 18. Important Grading Philosophy

Add this note prominently in the app:

> This dashboard provides evidence for Git workflow and collaboration review. It should not be used as a fully automated grade. Commit count, lines changed, and file count are imperfect measures of contribution. Instructors should combine this evidence with the demo, code quality, student explanations, and peer review.

---

## 19. Claude Code Instructions

When implementing:

1. Do not ask for permission after every milestone.
2. Make reasonable technical choices when details are missing.
3. Keep the app simple and working before adding stretch features.
4. Prioritize the MVP:
   - repo setup
   - GitHub ingestion
   - commit timeline
   - PR tracker
   - hygiene findings
   - scorecard
5. Use TypeScript throughout.
6. Keep the GitHub token server-side only.
7. Use the 4-layer backend architecture.
8. Use the Result pattern.
9. Add unit tests for validators and scoring.
10. Write a README that explains setup, environment variables, and usage.

---

## 20. Minimum Viable Product Checklist

The MVP is complete when:

- [ ] Instructor can add one GitHub repo.
- [ ] Instructor can define one sprint date range.
- [ ] Backend can ingest commits, branches, PRs, PR files, and PR reviews.
- [ ] Dashboard shows commit timeline by person.
- [ ] Dashboard tracks PRs and review status.
- [ ] App flags invalid branch names.
- [ ] App flags invalid/vague commit messages.
- [ ] App flags possible direct pushes.
- [ ] App flags self-merged PRs without external approval.
- [ ] App shows suggested Git Hygiene score.
- [ ] App shows evidence for every warning.
- [ ] GitHub token is never exposed to frontend.
- [ ] README explains how to run the project.
