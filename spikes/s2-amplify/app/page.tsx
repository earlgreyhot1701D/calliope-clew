"use client";

import { useEffect, useState } from "react";
import { backend } from "./backend";

type Note = { id: number; body: string };

export default function Page() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [user, setUser] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);
  const [notes, setNotes] = useState<Note[]>([]);
  const [body, setBody] = useState("");
  const [msg, setMsg] = useState("");

  async function loadNotes() {
    try {
      const r = await backend().from("spike_note").select("id, body").order("id");
      if (r.error) {
        setMsg("Could not load notes: " + r.error.message);
        return;
      }
      setNotes((r.data ?? []) as Note[]);
    } catch {
      setMsg("Could not reach the backend.");
    }
  }

  useEffect(() => {
    (async () => {
      try {
        const s = await backend().auth.getSession();
        const u = s.data?.session?.user;
        if (u) {
          setUser(u.email ?? "signed in");
          await loadNotes();
        }
      } catch {
        setMsg("Could not check sign-in.");
      }
      setChecking(false);
    })();
  }, []);

  async function signUp() {
    setMsg("");
    try {
      const r = await backend().auth.signUp.email({ email, password, name: email.split("@")[0] || "user" });
      if (r.error) {
        setMsg("Sign up failed: " + r.error.message);
        return;
      }
      setMsg("Signed up. Now sign in.");
    } catch {
      setMsg("Could not reach the backend.");
    }
  }

  async function signIn() {
    setMsg("");
    try {
      const r = await backend().auth.signIn.email({ email, password });
      if (r.error) {
        setMsg("Sign in failed: " + r.error.message);
        return;
      }
      setUser(email);
      setPassword("");
      await loadNotes();
    } catch {
      setMsg("Could not reach the backend.");
    }
  }

  async function signOut() {
    try {
      await backend().auth.signOut();
    } catch {
      setMsg("Could not sign out cleanly.");
    }
    setUser(null);
    setNotes([]);
  }

  async function addNote() {
    setMsg("");
    try {
      const r = await backend().from("spike_note").insert({ body });
      if (r.error) {
        setMsg("Could not save: " + r.error.message);
        return;
      }
      setBody("");
      await loadNotes();
    } catch {
      setMsg("Could not reach the backend.");
    }
  }

  if (checking) return <main style={{ padding: 24 }}>Checking sign-in...</main>;

  return (
    <main style={{ padding: 24, maxWidth: 480 }}>
      <h1>S2 spike</h1>
      {msg ? <p role="alert">{msg}</p> : null}
      {!user ? (
        <section>
          <label>
            Email <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" />
          </label>
          <br />
          <label>
            Password <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" />
          </label>
          <br />
          <button onClick={signUp}>Sign up</button> <button onClick={signIn}>Sign in</button>
        </section>
      ) : (
        <section>
          <p>Signed in as {user}</p>
          <button onClick={signOut}>Sign out</button>
          <h2>My notes</h2>
          <ul>
            {notes.map((n) => (
              <li key={n.id}>{n.body}</li>
            ))}
          </ul>
          <input value={body} onChange={(e) => setBody(e.target.value)} maxLength={280} />{" "}
          <button onClick={addNote}>Add note</button>
        </section>
      )}
    </main>
  );
}
