# Big Dipper AutoFix

**An AI-powered GitHub agent that analyzes coding tasks, identifies bugs, generates code fixes, runs tests, and prepares Pull Requests for human review.**

Big Dipper AutoFix is an automated code-fixing platform designed to simplify the bug-fixing workflow. It connects to GitHub repositories, processes assigned coding tasks, generates code changes, validates them through automated tests, and prepares changes for review before merging.

> **Language Support:** Currently supports JavaScript projects only.

## ✨ Key Features

- **GitHub Integration:** Connect repositories through a GitHub App.
- **Automated Bug Fixing:** Analyze coding tasks and generate relevant JavaScript code modifications.
- **Workspace Initialization:** Prepare isolated workspaces for repository-level tasks.
- **Automated Testing:** Execute tests and classify results into passed, failed, skipped, and not-run states.
- **Code Diff Viewer:** Review generated changes before approving them.
- **Pull Request Automation:** Create GitHub commits and Pull Requests for validated fixes.
- **Human-in-the-Loop Review:** Keep developers in control of the final approval and merge process.
- **Task Management:** Create, track, and manage tasks with persistent MongoDB storage.
- **Activity Timeline:** Track task execution through timestamped events.
- **Authentication:** Secure user registration and login using JWT-based authentication.
- **Task Isolation:** Keep workspaces and tasks scoped to their respective owners.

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
| JavaScript | <badge color="success">Supported</badge> |
| TypeScript | <badge color="warning">Not supported</badge> |
| Python | <badge color="warning">Not supported</badge> |
| Java | <badge color="warning">Not supported</badge> |
 
**Testing:** Jest is supported for JavaScript projects when a `package.json` is available.

## 🛠️ Tech Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, Vite |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JWT |
| Version Control | Git, GitHub |
| GitHub Integration | GitHub Apps API |
| Testing | Jest |
| Development | JavaScript, REST APIs |

## ⚙️ How It Works

1. **Connect Repository:** The user connects a GitHub repository through the Big Dipper AutoFix GitHub App.
2. **Create Task:** A coding task is submitted through the application.
3. **Initialize Workspace:** AutoFix prepares a workspace for the selected repository.
4. **Analyze & Fix:** The agent analyzes the task, identifies the relevant code and generates JavaScript modifications.
5. **Run Tests:** The modified code is tested and the results are classified.
6. **Review Changes:** The developer inspects generated code changes, execution logs and test results.
7. **Create Pull Request:** Once approved, the application creates a commit and opens a Pull Request on GitHub.
8. **Human Review:** The final changes remain subject to developer review and approval before merging.

## 🏗️ Architecture

The application follows a client-server architecture.

- **Frontend:** React provides the dashboard, authentication, task management, code viewer and execution status.
- **Backend:** Express.js handles API requests, authentication, task orchestration and GitHub integration.
- **Database:** MongoDB stores users, tasks, workspace information and execution history.
- **GitHub App:** Provides repository access and enables GitHub operations.
- **Agent Service:** Coordinates task processing, code modifications and test execution.

## 🔐 Security

- JWT-based authentication.
- Invite-code-controlled registration.
- Owner-scoped task and workspace access.
- Restricted GitHub repository permissions.
- Login rate limiting.
- Configurable task execution limits.

## ⚠️ Current Limitations

- Currently supports JavaScript projects only.
- Jest is used for automated testing when available.
- Dependency installation requiring external network access is not supported in the current execution environment.
- Projects requiring unavailable dependencies or external services may not execute successfully.

## 🚀 Future Improvements

- Support for additional programming languages.
- Broader testing framework support.
- Improved agent reasoning and code analysis.
- Enhanced execution environment and dependency management.
- More advanced task monitoring and debugging.

## 📌 Project Status

The core application workflow, GitHub integration, authentication, task management, code modification, testing and Pull Request workflow have been implemented.

The project is currently focused on UI refinement, testing and improving the overall developer experience.

---

**Big Dipper AutoFix** — Automating the repetitive parts of debugging while keeping developers in control.