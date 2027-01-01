// Job: The hamburger button and the nav tape, with the open state for small screens.
'use client';
import { useState } from "react";

export type NavCurrent = "build" | "add" | "memory" | "segments" | null;

export default function NavMenu({ current, segmentsHref }: { current: NavCurrent; segmentsHref: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button id="menu" type="button" aria-label="Menu" aria-expanded={open} aria-controls="site-nav" onClick={() => setOpen((o) => !o)}>
        ☰
      </button>
      <nav id="site-nav" aria-label="Main" className={open ? "open" : undefined}>
        <a href="/" aria-current={current === "build" ? "page" : undefined}>Build a talk</a>
        <a href="/add" aria-current={current === "add" ? "page" : undefined}>Add a talk</a>
        <a href="/memory" aria-current={current === "memory" ? "page" : undefined}>The Memory</a>
        <a href={segmentsHref} aria-current={current === "segments" ? "page" : undefined}>Segments</a>
      </nav>
    </>
  );
}