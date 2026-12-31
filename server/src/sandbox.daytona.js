// Cloud driver: runs the tests inside a Daytona sandbox instead of local Docker.
// Same result shape as sandbox.docker.js, so agent.service.js does not change.
const fs = require("fs");
const path = require("path");
const { Daytona, Image, DaytonaTimeoutError, DaytonaProcessExecutionTimeoutError } = require("@daytonaio/sdk");
const { redact } = require("./redact");

const NOT_RUN = { ran: false, passed: 0, failed: 0, skipped: 0, notRun: 1 };
const MAX_OUTPUT = 20000; // what we store, show and send to the model
const MAX_FILES = 500; // upload limits, so a huge repo cannot flood the sandbox
const MAX_TOTAL_BYTES = 5 * 1024 * 1024;
const REMOTE_DIR = "/tmp/app";
const SKIP_DIRS = new Set(["node_modules", ".git"]);

// Daytona builds this image once and reuses it, so later runs start quickly
const IMAGE = Image.base("node:20-slim").runCommands("npm install -g jest").workdir("/tmp");
const JEST_BIN = () => process.env.DAYTONA_JEST_BIN || "/usr/local/bin/jest";

let client;
function getClient() {
  if (!process.env.DAYTONA_API_KEY) throw new Error("DAYTONA_API_KEY is not set");
  if (!client) client = new Daytona({ apiKey: process.env.DAYTONA_API_KEY });
  return client;
}

function clean(text) {
  const safe = redact(text);
  if (safe.length <= MAX_OUTPUT) return safe;
  const half = MAX_OUTPUT / 2;
  return `${safe.slice(0, half)}\n... [output shortened] ...\n${safe.slice(-half)}`;
}

function classify(reportText) {
  try {
    const json = JSON.parse(reportText.slice(reportText.indexOf("{"), reportText.lastIndexOf("}") + 1));
    return {
      ran: true,
      passed: json.numPassedTests,
      failed: json.numFailedTests + json.numRuntimeErrorTestSuites,
      skipped: json.numPendingTests + json.numTodoTests,
      notRun: 0,
    };
  } catch {
    return { ...NOT_RUN };
  }
}

// Plain files only: symlinks and special files are skipped, and the size is capped
function collectFiles(root) {
  const files = [];
  let total = 0;
  (function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (!SKIP_DIRS.has(entry.name)) walk(full);
      } else if (entry.isFile()) {
        const size = fs.statSync(full).size;
        total += size;
        if (files.length + 1 > MAX_FILES || total > MAX_TOTAL_BYTES) {
          throw new Error(`Repository is too large for the cloud sandbox (limit ${MAX_FILES} files, ${MAX_TOTAL_BYTES / 1024 / 1024} MB)`);
        }
        const rel = path.relative(root, full).split(path.sep).join("/");
        files.push({ rel, full });
      }
    }
  })(root);
  return files;
}

const shQuote = (s) => `'${s.replace(/'/g, `'\\''`)}'`;

async function readRemote(sandbox, remotePath) {
  try {
    const buf = await sandbox.fs.downloadFile(remotePath);
    return buf.toString("utf8");
  } catch {
    return "";
  }
}

async function runTests(repoPath, { timeoutMs = 60000 } = {}) {
  const start = Date.now();
  const unavailable = (msg) => ({
    passed: false,
    exitCode: null,
    timedOut: false,
    dockerDown: true, // field name kept so the agent treats it as "sandbox unavailable"
    counts: { ...NOT_RUN },
    output: msg,
    durationMs: Date.now() - start,
  });

  let daytona;
  let sandbox;
  try {
    daytona = getClient();
    const files = collectFiles(repoPath);

    sandbox = await daytona.create(
      {
        image: IMAGE,
        resources: { cpu: 1, memory: 1, disk: 3 },
        networkBlockAll: true, // same rule as the Docker sandbox: no network
        ephemeral: true, // deleted as soon as it stops
        autoStopInterval: 5, // safety net: stops by itself if cleanup ever fails
        labels: { app: "autofix" },
      },
      { timeout: 180 }
    );

    // create the folders, then upload every file
    const dirs = [...new Set(files.map((f) => path.posix.dirname(`${REMOTE_DIR}/${f.rel}`)))];
    await sandbox.process.executeCommand(`mkdir -p ${dirs.map(shQuote).join(" ")}`);
    await sandbox.fs.uploadFiles(
      files.map((f) => ({ source: fs.readFileSync(f.full), destination: `${REMOTE_DIR}/${f.rel}` }))
    );

    // Jest's JSON report goes to a file and its readable report (stderr) to another file,
    // so nothing depends on how the SDK merges output streams
    let exitCode = null;
    let timedOut = false;
    let stdoutFallback = "";
    try {
      const resp = await sandbox.process.executeCommand(
        `${JEST_BIN()} --ci --json --outputFile=/tmp/report.json 2>/tmp/stderr.txt`,
        REMOTE_DIR,
        undefined,
        Math.ceil(timeoutMs / 1000)
      );
      exitCode = resp.exitCode;
      stdoutFallback = resp.result || "";
    } catch (e) {
      if (e instanceof DaytonaProcessExecutionTimeoutError || e instanceof DaytonaTimeoutError) timedOut = true;
      else throw e;
    }

    const report = timedOut ? "" : await readRemote(sandbox, "/tmp/report.json");
    const stderr = await readRemote(sandbox, "/tmp/stderr.txt");
    const counts = timedOut ? { ...NOT_RUN } : classify(report);

    return {
      passed: exitCode === 0 && !timedOut && counts.ran,
      exitCode,
      timedOut,
      dockerDown: false,
      counts,
      output: clean(stderr || stdoutFallback) + (timedOut ? "\n[TIMEOUT: tests took too long]" : ""),
      durationMs: Date.now() - start,
    };
  } catch (e) {
    console.error("Daytona sandbox error:", e.message);
    return unavailable(`Cloud sandbox error: ${redact(e.message)}`);
  } finally {
    if (sandbox) {
      try { await daytona.delete(sandbox); } catch (e) { console.error("Daytona cleanup failed:", e.message); }
    }
  }
}

module.exports = { runTests };