// Job: A real button for any control whose behavior belongs to a later block; it opens the "Not built yet" dialog.
'use client';
import type { ReactNode } from "react";
import { useNotBuilt } from "./NotBuiltPanel";

type Props = {
  title: string;
  body: string;
  children: ReactNode;
  className?: string;
  id?: string;
};

export default function NotBuiltButton({ title, body, children, className, id }: Props) {
  const open = useNotBuilt();
  return (
    <button type="button" id={id} className={className} onClick={() => open(title, body)}>
      {children}
    </button>
  );
}