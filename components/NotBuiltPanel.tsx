// Job: The one "Not built yet" dialog in the mockup's paper, and the context that opens it from any control.
'use client';
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";

type Opener = (title: string, body: string) => void;
const PanelContext = createContext<Opener>(() => {});

export function useNotBuilt(): Opener {
  return useContext(PanelContext);
}

export default function NotBuiltPanel({ children }: { children: ReactNode }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [text, setText] = useState({ title: "Not built yet", body: "" });
  const open = useCallback<Opener>((title, body) => {
    setText({ title, body });
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);
  const value = useMemo(() => open, [open]);
  return (
    <PanelContext.Provider value={value}>
      {children}
      <dialog ref={dialogRef} aria-labelledby="panelTitle">
        <h2 id="panelTitle">Not built yet</h2>
        <p>
          <strong>{text.title}.</strong> {text.body}
        </p>
        <div className="line">
          <button id="confirmSave" type="button" onClick={() => dialogRef.current?.close()}>
            Got it
          </button>
        </div>
      </dialog>
    </PanelContext.Provider>
  );
}