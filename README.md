# Big Dipper AutoFix

**An AI agent that turns a failing test into a reviewed GitHub pull request.**

Big Dipper AutoFix reads your failing tests, proposes a fix with an LLM, proves the fix by running your tests inside an isolated Docker sandbox, and waits for a human to approve before it opens a pull request. It never merges anything.

> **Language support:** JavaScript projects with Jest tests only.

## ✨ Key Features

- **Sign in with GitHub:** Users sign in through a GitHub App and choose which repositories AutoFix can use. No token to create or paste.
- **Sandboxed test execution:** Every test run happens in a Docker container with no network access, limited memory and CPU, and a timeout.
- **Automated bug fixing:** An LLM (`openai/gpt-oss-120b` on Groq) reads the task, the selected file and the tests, then proposes a corrected file.
- **Bounded retry loop:** If the tests still fail, the failure output is fed back to the model for up to 3 attempts.
- **Test classification:** Results are reported as passed, failed, skipped or not run. "Not run" is never shown as a failed fix.
- **Read-only coding workspace:** File tabs, a side-by-side Monaco diff, a terminal panel with the exit code, and an agent activity timeline.
- **Human-in-the-loop review:** Approve, Request changes, or Discard. Approving a GitHub task opens a pull request; AutoFix never merges.
- **Request changes:** Your comment starts a new bounded round of fixes (up to 3 review rounds).
- **Activity timeline:** Every state change (queued, retrieving, testing, editing, fixing, awaiting review, accepted...) is stored with a timestamp.
- **Accounts and task isolation:** Email or GitHub accounts, JWT sessions, and every task and workspace file is scoped to its owner.
- **Secret redaction:** Keys and tokens are removed from sandbox output, error messages, model prompts and the file viewer.
- **Demo repositories:** 10 seeded bugs you can run without connecting GitHub.

## Screenshots

### 1. Login Page
![Login Page](docs/screenshots/login.png)

### 2. Task Dashboard
![Task Dashboard](docs/screenshots/tasks.png)

### 3. Task Details Page
![Task Details](docs/screenshots/task-detail.png)

### 4. Code Diff View
![Code Diff](docs/screenshots/code-diff.png)

### 5. GitHub Pull Request
![GitHub Pull Request](docs/screenshots/github-pr.png)

## 🧩 Language Support

| Language | Support |
|---|---|
| JavaScript (`.js`, `.mjs`, `.cjs`) | ✅ Supported |
| TypeScript | ❌ Not supported |
| Python | ❌ Not supported |
| Java | ❌ Not supported |

**Testing:** Jest, for projects that have a `package.json` at the top level. Files in other languages are refused with a clear message.

## 🛠️ Tech Stack

| Category | Technologies |
|---|---|
| Frontend | React, Vite, React Router, Monaco Editor (`@monaco-editor/react`) |
| Backend | Node.js, Express |
| Database | MongoDB Atlas, Mongoose |
| AI model | Groq API, `openai/gpt-oss-120b` |
| Sandbox | Docker (`--network none`, memory and CPU limits, timeout) |
| Testing | Jest (run inside the sandbox, JSON report parsed for results) |
| Authentication | JWT, bcrypt (`bcryptjs`), GitHub App sign-in |
| Token storage | AES-256-GCM encryption (Node `crypto`) |
| GitHub integration | GitHub Apps (user-to-server tokens), GitHub REST API, `git` |
| Security middleware | `express-rate-limit`, CORS allow-list |
| Diffing | `diff` |
| Version control | Git, GitHub |

## ⚙️ How It Works

1. **Sign in:** Log in with email, or with GitHub through the GitHub App.
2. **Choose repositories:** On GitHub, pick which repositories AutoFix may use. The list in Settings shows only those.
3. **Create a task:** Choose a repository and a JavaScript file, then describe what is wrong.
4. **Clone and copy:** AutoFix shallow-clones the repository into a temporary workspace. The original is never modified.
5. **Baseline test run:** The tests run in the Docker sandbox. If they cannot run, or need packages that cannot be installed, the task stops with an explicit message and the model is not asked to guess.
6. **Fix and verify:** The model proposes a corrected file. Only the selected file may be edited. The tests run again in the sandbox, and failures are fed back for up to 3 attempts.
7. **Review:** You see the diff, the test classification, the terminal output and the activity timeline.
8. **Decide:** Approve, request changes (starts a new bounded round with your comment), or discard.
9. **Pull request:** On approval, AutoFix creates a branch from the exact commit it worked on, makes one commit, and opens a pull request with the test results in its description. Merging stays with you.

## 🏗️ Architecture

```
React (Vite) ──► Express API ──► Agent service ──► Groq API (LLM patch)
                     │                │
                     │                └──► Docker sandbox (Jest, no network)
                     │
                     ├──► MongoDB (users, tasks, events, encrypted GitHub tokens)
                     └──► GitHub (OAuth sign-in, clone, branch, commit, pull request)
```

- **Frontend:** Login, task list, create-task form, the coding workspace (Monaco diff, file tabs, terminal, timeline), review actions, and Settings.
- **Backend:** Authentication, task lifecycle, per-user limits, GitHub integration, and the file routes for the workspace.
- **Agent service:** Copies the repository, runs the baseline, calls the model, validates and writes the patch, runs the tests, and retries.
- **Sandbox service:** Runs Jest in a throwaway Docker container and classifies the results.
- **GitHub services:** Sign-in, installed-repository listing, token refresh, clone, and pull request creation.

## 🔐 Security

- **Sandboxed execution:** No network, 512 MB memory, 1 CPU, 60 second timeout, container removed after each run.
- **Edit restrictions:** The model may only edit the file(s) selected for the task. Anything else is rejected.
- **Path safety:** Paths are resolved against the task workspace, with symlinks followed, and anything outside it is refused.
- **Secret handling:** Secrets are redacted from sandbox output, errors, prompts and the file viewer. A file that contains a secret is never sent to the model.
- **Output caps:** Sandbox output is capped, so a noisy repository cannot fill memory or the database.
- **GitHub tokens:** Stored encrypted with AES-256-GCM, bound to the user and purpose, never sent to the browser or the model, and deleted (and revoked on GitHub) when the user disconnects.
- **Least privilege:** The GitHub App acts with the user's own token, so it can only touch repositories the user chose to install it on.
- **Sign-in protection:** Single-use OAuth state tied to the browser by an httpOnly cookie; GitHub accounts are keyed by numeric id, never merged by email.
- **Accounts:** bcrypt password hashing, JWT sessions, invite-code-controlled registration, login rate limiting, owner-scoped tasks (other people's task ids return "not found").
- **Limits:** At most 2 running tasks per user and 30 tasks per day.
- **Human approval:** A pull request is only opened after a person approves, and only if the checks passed. AutoFix never merges.

## 📊 Evaluation

The `benchmarks/` folder holds 10 small Node and Jest projects with one seeded bug each (off-by-one, sort order, null handling, leap year, chunking, word count, interval merging, LRU cache eviction, async retry).

```bash
node server/src/benchmark.js
```

**Result:** across 3 runs of the 10 bugs, the agent produced a passing fix in 30 of 30 runs, all on the first attempt.

**Honest notes:**
- The bugs are short and single-file, so this benchmark does not stress the retry loop.
- An earlier version appeared to need retries on almost every bug. The cause was a missing `package.json` in my own test projects, not the model. After fixing the harness and restricting the agent to the selected files, the first attempt was correct every time.
- Results from 3 runs of 10 small bugs show the pipeline works. They do not show how it performs on real-world repositories.

## 🚀 Getting Started

**Requirements:** Node.js 18+, Docker Desktop, a MongoDB Atlas cluster, a Groq API key, and a GitHub App.

1. **Install dependencies**
   ```bash
   npm install
   cd client && npm install && cd ..
   ```

2. **Build the sandbox image** (Docker Desktop must be running)
   ```bash
   docker build -t autofix-sandbox ./sandbox
   ```

3. **Create a GitHub App** (GitHub, Settings, Developer settings, GitHub Apps)
   - Callback URL: `http://localhost:5173/auth/github/callback`
   - Setup URL: `http://localhost:5173/settings`
   - Repository permissions: Contents and Pull requests set to Read and write
   - Expire user authorization tokens: on. Webhook: off.

4. **Configure the environment**
   Create a `.env` file in the project root with your database, authentication, encryption, AI and GitHub App credentials. This file holds secrets and is ignored by Git, so never commit it.

5. **Run**
   ```bash
   node server/src/server.js          # API on http://localhost:4000
   cd client && npm run dev           # app on http://localhost:5173
   ```
## ⚠️ Current Limitations

- JavaScript projects with Jest tests only.
- The sandbox has no network, so `npm install` cannot run. Repositories whose tests need installed packages stop with a clear message.
- One file per task, and one commit per pull request.
- Requires Docker to be running on the machine that hosts the server, so it is not deployed on a public host. It runs locally, or on a laptop exposed through a tunnel for demos.
- Registration is invite-only. There is no password reset or email verification.
- GitHub rate limits and the Groq token limit are shared by all users.
- Organization-owned repositories may need an owner to approve the GitHub App installation.
- Only the first 100 installations and 100 repositories per installation are listed.
- The benchmark is small and the bugs are simple (see Evaluation).

## 🚀 Future Improvements

- Install dependencies in a controlled step before the offline test run.
- Multi-file fixes and a planning step that shows a JSON plan before any edit.
- More languages and test frameworks (Python with pytest first).
- Stronger sandbox hardening: process limits, non-root user, dropped capabilities.
- A cancel button for running tasks, and deleting task history.
- GitHub check runs on the pull request, and a `.autofix.yml` repository config.
- A hosted deployment on a server that can run Docker.

## 📌 Project Status

The core workflow is implemented and working end to end: GitHub sign-in, repository selection, sandboxed testing, bounded retries, review, request-changes, and real pull requests. The project is now in the polishing and documentation stage.

---

**Big Dipper AutoFix**: automating the repetitive parts of debugging while keeping developers in control.
