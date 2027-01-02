// Job: The footer's Sign in link, or Sign out for a signed-in speaker, which ends the session and returns to the demo.
'use client';
import { useState } from "react";
import { backendClient } from "../lib/backend-browser.js";
import { useMode } from "./ModeProvider";
export default function AccountLinks() {
  const { mode, backend } = useMode();
  const [note, setNote] = useState("");
  if (mode !== "account") return <a href="/signin">Sign in</a>;
  async function signOut() {
    try {
      if (backend) await backendClient(backend).auth.signOut();
    } catch {
      setNote("We couldn't reach the server, but this page has signed you out.");
    }
    window.location.assign("/");
  }
  return (
    <>
      <button type="button" onClick={signOut}>
        Sign out
      </button>
      {note ? <span role="status">{note}</span> : null}
    </>
  );
}
