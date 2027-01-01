// Job: The What changed page: the shell around the version diff, for the sample's talks and for talks saved in this browser.
import Shell from "../../../components/Shell";
import WhatChanged, { type Changes } from "../../../components/WhatChanged";
import { sampleData, loadDemo } from "../../../lib/ui/demo";
import { whatChanged } from "../../../lib/version-match.js";
export const dynamicParams = true;
export function generateStaticParams() {
  return sampleData.talks.map((t) => ({ talkId: t.id }));
}
export default async function Page({ params }: { params: Promise<{ talkId: string }> }) {
  const { talkId } = await params;
  const result = loadDemo();
  // A talk the sample does not know may be one saved in this browser, which only the browser can read.
  const initial = sampleData.talks.some((t) => t.id === talkId) ? (whatChanged(sampleData, talkId) as Changes) : null;
  return (
    <Shell current="segments" ownerName={result.ok ? result.model.ownerName : undefined} segmentsHref={result.ok ? result.model.segmentsHref : undefined}>
      <WhatChanged talkId={talkId} initial={initial} />
    </Shell>
  );
}
