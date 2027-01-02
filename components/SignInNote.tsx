// Job: The sticky note that signs a speaker in or makes an account, with plain sentences for every problem.
'use client';
import { useState, type FormEvent } from "react";
import { backendClient } from "../lib/backend-browser.js";
import { checkSignInForm, signInMessage } from "../lib/signin-form.js";
import { useMode } from "./ModeProvider";
type Kind = "signin" | "signup";
export default function SignInNote() {
  const { backend } = useMode();
  const [kind, setKind] = useState<Kind>("signin");
  const [form, setForm] = useState({ email: "", password: "", name: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (field: "email" | "password" | "name", value: string) => setForm((f) => ({ ...f, [field]: value }));
  const problem = (field: string) => (errors[field] ? <small className="flag" id={`signin-${field}-error`}>{errors[field]}</small> : null);
  const aria = (field: string) => ({ id: `signin-${field}`, "aria-invalid": errors[field] ? true : undefined, "aria-describedby": errors[field] ? `signin-${field}-error` : undefined });
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setMessage("");
    const found = checkSignInForm(form, kind);
    setErrors(found);
    const first = ["name", "email", "password"].find((f) => found[f]);
    if (first) {
      document.getElementById(`signin-${first}`)?.focus();
      return;
    }
    if (!backend) {
      setMessage("Sign-in isn't set up on this copy of the app. You can use the demo.");
      return;
    }
    setBusy(true);
    try {
      const auth = backendClient(backend).auth;
      const email = form.email.trim();
      const result = kind === "signin" ? await auth.signIn.email({ email, password: form.password }) : await auth.signUp.email({ email, password: form.password, name: form.name.trim() });
      const sentence = signInMessage(result.error);
      if (sentence) {
        setMessage(sentence);
        return;
      }
      if (kind === "signup" && !result.data?.session) {
        setMessage("Check your email to confirm your account, then sign in.");
        return;
      }
      setMessage("Signed in. Opening your talks...");
      window.location.assign("/");
    } catch {
      setMessage("That didn't work. Try again in a moment.");
    } finally {
      setBusy(false);
    }
  }
  const swap = (next: Kind) => {
    setKind(next);
    setErrors({});
    setMessage("");
  };
  return (
    <form className="paper note pin" noValidate onSubmit={submit}>
      <h2>{kind === "signin" ? "Sign in" : "Make an account"}</h2>
      {kind === "signup" ? (
        <label className="field">
          <span>Name</span>
          <input value={form.name} autoComplete="name" onChange={(e) => set("name", e.target.value)} {...aria("name")} />
          {problem("name")}
        </label>
      ) : null}
      <label className="field">
        <span>Email</span>
        <input type="email" value={form.email} autoComplete="email" onChange={(e) => set("email", e.target.value)} {...aria("email")} />
        {problem("email")}
      </label>
      <label className="field">
        <span>Password</span>
        <input type="password" value={form.password} autoComplete={kind === "signin" ? "current-password" : "new-password"} onChange={(e) => set("password", e.target.value)} {...aria("password")} />
        {problem("password")}
      </label>
      <button type="submit" className="stamp" disabled={busy}>
        {kind === "signin" ? "Sign in" : "Make my account"}
      </button>
      <p role="status">{message}</p>
      {kind === "signin" ? (
        <button type="button" className="linkish" onClick={() => swap("signup")}>
          New here? Make an account
        </button>
      ) : (
        <button type="button" className="linkish" onClick={() => swap("signin")}>
          I have an account
        </button>
      )}
    </form>
  );
}
