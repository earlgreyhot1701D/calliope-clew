// Job: The What changed page: the shell around the version diff, for the sample's or this browser's talks, or the signed-in speaker's own.
import Shell from "../../../components/Shell";
import WhatChanged, { type Changes } from "../../../components/WhatChanged";
import { sampleData } from "../../../lib/ui/demo";
import { whatChanged } from "../../../lib/version-match.js";
import { pageData } from "../../page-data";
export const dynamic = "force-dynamic";
export default async function Page({ params }: { params: Promise<{ talkId: string }> }) {
  const { talkId } = await params;
  const { account, result } = await pageData();
  const source = account ? account.data : sampleData;
  // In demo mode a talk the sample does not know may be one saved in this browser, which only the browser can read.
  const initial = source && source.talks.some((t: { id: string }) => t.id === talkId) ? (whatChanged(source, talkId) as Changes) : null;
  return (
    <Shell current="segments" ownerName={result.ok ? result.model.ownerName : undefined} segmentsHref={result.ok ? result.model.segmentsHref : undefined} account={account}>
      <WhatChanged talkId={talkId} initial={initial} />
    </Shell>
  );
}