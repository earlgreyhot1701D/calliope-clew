// Job: The frame every screen sits in: wordmark, nav tape, demo or account ribbon, and the footer tape with Export, Sign in or out, and About.
import type { ReactNode } from "react";
import { backendEnv } from "../server/session.js";
import AccountLinks from "./AccountLinks";
import { ModeProvider } from "./ModeProvider";
import NavMenu, { type NavCurrent } from "./NavMenu";
import NotBuiltButton from "./NotBuiltButton";
import NotBuiltPanel from "./NotBuiltPanel";
type Props = {
  current: NavCurrent;
  ownerName?: string;
  segmentsHref?: string;
  /** The signed-in speaker: id, name and their own data (null when it could not load); absent in demo mode. */
  account?: { id?: string; name: string; data?: any } | null;
  children: ReactNode;
};
export default function Shell({ current, ownerName, segmentsHref = "/segments", account = null, children }: Props) {
  // Read at request time on the server: the URL and the publishable key are safe in a browser; nothing else is passed.
  const backend = backendEnv();
  const mode = { mode: account ? ("account" as const) : ("demo" as const), name: account ? account.name : null, id: account?.id ?? null, backend, data: account?.data ?? null };
  return (
    <ModeProvider value={mode}>
      <NotBuiltPanel>
        <header>
          <a id="brand" href="/">Calliope Clew</a>
          <span className="motto">Remembers every talk you give, so the next one lands.</span>
          <NavMenu current={current} segmentsHref={segmentsHref} />
          {account ? (
            <div id="demo" className="account">
              Signed in as {account.name}
            </div>
          ) : (
            <div id="demo">
              Demo mode, sample speaker
              {ownerName ? (
                <>
                  <br />
                  {ownerName}
                </>
              ) : null}
            </div>
          )}
        </header>
        {children}
        <footer>
          <NotBuiltButton title="Export my data" body="Exporting your data arrives in a later block. Nothing was downloaded.">
            Export my data
          </NotBuiltButton>
          <AccountLinks />
          <a href="https://clewlabs.org" target="_blank" rel="noopener">About</a>
        </footer>
      </NotBuiltPanel>
    </ModeProvider>
  );
}
