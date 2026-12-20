import { useEffect, useState } from "react";
import { useAuth } from "../AuthContext";
import { api } from "../api";

function GithubMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}

const STEPS = [
  { n: "01", title: "Describe the problem", text: "Pick a repository and file, and say what is wrong in plain words." },
  { n: "02", title: "The agent fixes it, in a sandbox", text: "Every patch is tested in an isolated container with no network, and retried when tests fail." },
  { n: "03", title: "You review and approve", text: "Read the diff and the test results. Only then is a pull request opened. AutoFix never merges." },
];

export default function Login() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState("login");
  // until the server answers, assume the safer setting: a code is required
  const [cfg, setCfg] = useState({ githubEnabled: true, inviteRequired: true });
  const [form, setForm] = useState({ name: "", email: "", password: "", inviteCode: "" });
  const [ghInvite, setGhInvite] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.githubConfig().then(setCfg).catch(() => {});
  }, []);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const signup = mode === "register";

  async function github() {
    setError("");
    setBusy(true);
    try {
      const { url } = await api.githubStart({ inviteCode: ghInvite.trim() });
      window.location.assign(url);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (signup && !form.name.trim()) return setError("Name is required");
    if (!form.email.trim()) return setError("Please enter your email");
    if (!form.password) return setError("Please enter your password");
    if (signup && !form.inviteCode.trim()) return setError("Enter your invite code");

    setBusy(true);
    try {
      if (signup) {
        await register({
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          inviteCode: form.inviteCode.trim(),
        });
      } else {
        await login(form.email.trim(), form.password);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login">
      <section className="hero">
        <div className="eyebrow blue">Big Dipper / AutoFix</div>
        <h1 className="hero-title">From a failing test to a reviewed pull request.</h1>
        <p className="hero-lede">
          AutoFix reads your failing tests, proposes a fix, proves it in a sandbox, and waits for your approval.
        </p>

        <ol className="how">
          {STEPS.map((s) => (
            <li key={s.n}>
              <span className="how-n mono">{s.n}</span>
              <div>
                <b>{s.title}</b>
                <p>{s.text}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="mini" aria-hidden="true">
          <div className="mini-bar"><i /><i /><i /><span className="mono">Example run</span></div>
          <div className="mini-body mono">
            <div className="d">- return year % 4 === 0;</div>
            <div className="a">+ return year % 4 === 0 &amp;&amp; (year % 100 !== 0 || year % 400 === 0);</div>
            <div className="ok">✓ 4 / 4 tests passed · sandbox, no network</div>
          </div>
        </div>
      </section>

      <section className="signin">
        <h2 className="signin-title">{signup ? "Create your account" : "Welcome back"}</h2>
        <p className="muted">{signup ? "Sign up to start fixing bugs." : "Log in to continue."}</p>

        <div className="card">
          {cfg.githubEnabled && (
            <>
              <button type="button" className="gh-btn" onClick={github} disabled={busy}>
                <GithubMark /> Continue with GitHub
              </button>
              {cfg.inviteRequired && (
                <>
                  <label>Invite code (first time only)</label>
                  <input value={ghInvite} onChange={(e) => setGhInvite(e.target.value)} autoComplete="off" />
                </>
              )}
              <p className="muted small" style={{ marginTop: 8 }}>
                You choose which repositories AutoFix can see on GitHub. No token to create or paste.
              </p>
              <div className="divider">or use email</div>
            </>
          )}

          <form onSubmit={submit} noValidate>
            {signup && (
              <>
                <label>Name</label>
                <input value={form.name} onChange={set("name")} autoComplete="name" />
              </>
            )}
            <label>Email</label>
            <input type="email" value={form.email} onChange={set("email")} autoComplete="email" />
            <label>Password</label>
            <input
              type="password"
              value={form.password}
              onChange={set("password")}
              autoComplete={signup ? "new-password" : "current-password"}
            />
            {signup && (
              <>
                <label>Invite code</label>
                <input value={form.inviteCode} onChange={set("inviteCode")} autoComplete="off" />
              </>
            )}
            {error && <p className="error top">{error}</p>}
            <button className="auth-btn" disabled={busy}>
              {busy ? "Please wait..." : signup ? "Sign up" : "Log in"}
            </button>

            <p className="auth-switch">
              {signup ? "Already have an account? " : "Don't have an account? "}
              <button
                type="button"
                className="linkbtn"
                onClick={() => { setMode(signup ? "login" : "register"); setError(""); }}
              >
                {signup ? "Log in" : "Sign up"}
              </button>
            </p>
          </form>
        </div>

        <p className="muted small fine">Your code runs in an isolated container. Nothing is merged without your approval.</p>
      </section>
    </main>
  );
}