// Job: Tell every client component whether this page is the demo or a signed-in account, where the backend is, and the speaker's own data.
'use client';
import { createContext, useContext, type ReactNode } from "react";
export type Backend = { url: string; key: string } | null;
export type Mode = { mode: "demo" | "account"; name: string | null; id: string | null; backend: Backend; data: any | null };
const ModeContext = createContext<Mode>({ mode: "demo", name: null, id: null, backend: null, data: null });
export function ModeProvider({ value, children }: { value: Mode; children: ReactNode }) {
  return <ModeContext.Provider value={value}>{children}</ModeContext.Provider>;
}
export const useMode = () => useContext(ModeContext);
