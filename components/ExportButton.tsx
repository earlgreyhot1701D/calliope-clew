// Job: The footer's Export my data: one ExportFile download, the demo's data or the signed-in speaker's, checked before it leaves.
'use client';
import { useState } from "react";
import { demoExport, exportName, exportText } from "../lib/export-file.js";
import { sampleData } from "../lib/ui/demo";
import { useMode } from "./ModeProvider";
export default function ExportButton() {
  const { mode } = useMode();
  const [note, setNote] = useState("");
  async function exportNow() {
    setNote("");
    let data: any;
    try {
      if (mode === "account") {
        const response = await fetch("/api/export", { credentials: "same-origin", cache: "no-store" });
        if (!response.ok) {
          setNote(response.status === 401 ? "You're signed out. Sign in again to export your data." : "We couldn't build the export file, so nothing was downloaded.");
          return;
        }
        data = await response.json();
      } else {
        data = demoExport(sampleData, window.localStorage);
      }
    } catch {
      setNote("We couldn't build the export file, so nothing was downloaded.");
      return;
    }
    const checked = exportText(data);
    if (!checked.ok) {
      setNote("We couldn't build the export file, so nothing was downloaded.");
      return;
    }
    try {
      const url = URL.createObjectURL(new Blob([checked.text], { type: "application/json;charset=utf-8" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = exportName();
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 0);
      setNote(`Downloaded ${link.download}.`);
    } catch {
      setNote("Your browser blocked the download.");
    }
  }
  return (
    <>
      <button type="button" onClick={exportNow}>
        Export my data
      </button>
      {note ? <span role="status">{note}</span> : null}
    </>
  );
}
