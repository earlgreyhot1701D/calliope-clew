// Job: The frame every screen sits in: wordmark, nav tape, demo ribbon and footer tape.
import type { ReactNode } from "react";
import NavMenu, { type NavCurrent } from "./NavMenu";
import NotBuiltButton from "./NotBuiltButton";
import NotBuiltPanel from "./NotBuiltPanel";

type Props = {
  current: NavCurrent;
  ownerName?: string;
  segmentsHref?: string;
  children: ReactNode;
};

export default function Shell({ current, ownerName, segmentsHref = "/segments", children }: Props) {
  return (
    <NotBuiltPanel>
      <header>
        <a id="brand" href="/">Calliope Clew</a>
        <span className="motto">Remembers every talk you give, so the next one lands.</span>
        <NavMenu current={current} segmentsHref={segmentsHref} />
        <div id="demo">
          Demo mode, sample speaker
          {ownerName ? (
            <>
              <br />
              {ownerName}
            </>
          ) : null}
        </div>
      </header>
      {children}
      <footer>
        <NotBuiltButton title="Export my data" body="Exporting your data arrives in a later block. Nothing was downloaded.">
          Export my data
        </NotBuiltButton>
        <NotBuiltButton title="Sign in" body="Signing in arrives in a later block. You are in demo mode.">
          Sign in
        </NotBuiltButton>
        <a href="https://clewlabs.org" target="_blank" rel="noopener">About</a>
      </footer>
    </NotBuiltPanel>
  );
}