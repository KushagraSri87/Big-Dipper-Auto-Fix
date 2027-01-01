# Big Dipper AutoFix

**An AI agent that turns a failing test into a reviewed GitHub pull request.**

AutoFix reads your failing tests, proposes a fix with an LLM, checks it by running the tests in an isolated sandbox, and waits for your approval before opening a pull request. It never merges anything.

**Live demo:** https://big-dipper-auto-fix.vercel.app

> Supports JavaScript projects with Jest tests only. The backend runs on a free tier, so the first request after a quiet period can take about a minute.

## Features

- **Sign in with GitHub** through a GitHub App, and choose which repositories AutoFix can use.
- **Sandboxed test runs** in Daytona cloud sandboxes (hosted) or Docker (local).
- **Automated fixing** with `openai/gpt-oss-120b` on Groq, with up to 3 attempts per round.
- **Human review:** approve, request changes (up to 3 rounds) or discard.
- **Coding workspace:** file tabs, side-by-side diff, terminal output and activity timeline.
- **Clear test results:** passed, failed, skipped or not run.
- **Demo repositories:** 10 seeded bugs you can run without connecting a repository.

## How it works

1. Sign in and pick a repository and a JavaScript file.
2. Describe what is wrong.
3. AutoFix clones the repository into a temporary workspace and runs the tests.
4. The model proposes a fix for the selected file, and the tests run again.
5. You review the diff and results.
6. On approval, AutoFix creates a branch and opens a pull request. Merging stays with you.

## Architecture

```
React (Vercel) ──► Express API (Render) ──► Groq API
                        │
                        ├──► Daytona sandbox (Jest)
                        ├──► MongoDB Atlas
                        └──► GitHub
```

Vercel forwards `/api` requests to Render (see `client/vercel.json`).

## Tech stack

| Area | Technologies |
|---|---|
| Frontend | React, Vite, React Router, Monaco Editor |
| Backend | Node.js, Express |
| Database | MongoDB Atlas, Mongoose |
| AI | Groq API |
| Sandbox | Daytona, Docker |
| Auth | JWT, bcrypt, GitHub App |
| Hosting | Vercel, Render |

## Security

- Tests run in an isolated sandbox, never directly on the API server. The local Docker sandbox has no network, 512 MB memory, 1 CPU and a 60 second timeout.
- The model can only edit the selected file, and paths outside the workspace are refused.
- Secrets are redacted from output, errors, prompts and the file viewer.
- GitHub tokens are encrypted with AES-256-GCM and never sent to the browser or the model.
- Passwords are hashed with bcrypt, logins are rate limited, and tasks are private to their owner.
- Per-user and app-wide daily task limits control usage.
- A pull request opens only after a person approves and the checks pass.

## Evaluation

`benchmarks/` holds 10 small single-file bugs. Across 3 runs, the agent produced a passing fix in 30 of 30, all on the first attempt. This shows the pipeline works, not how it performs on real-world repositories.

```bash
node server/src/benchmark.js
```

## Run locally

**Requirements:** Node.js 18+, Docker Desktop, MongoDB Atlas, a Groq API key and a GitHub App.

```bash
npm install
cd server && npm install && cd ..
cd client && npm install && cd ..
docker build -t autofix-sandbox ./sandbox
node server/src/server.js      # API on http://localhost:4000
cd client && npm run dev       # app on http://localhost:5173
```

In your GitHub App, set the callback URL to `http://localhost:5173/auth/github/callback`, and give Contents and Pull requests read and write access.

### Configuration

Create a `.env` file in the project root with your database, authentication, encryption, AI and GitHub App credentials. This file holds secrets and is ignored by Git, so never commit it.

## Limitations

- JavaScript and Jest only, with `package.json` at the top level.
- One file per task and one commit per pull request.
- Repositories whose tests need installed packages may not run.
- On the free hosting tier, task files are lost when the server sleeps or restarts, so the Files tab and Request changes stop working for older tasks. Approving still works.
- No password reset or email verification.
- Groq and GitHub rate limits are shared by all users.
