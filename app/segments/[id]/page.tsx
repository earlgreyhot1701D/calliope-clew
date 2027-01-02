// Job: One segment up close: its exact words, the talks that used it with tally marks, and its sources, in demo or signed-in mode.
import SavedScreen from "../../../components/SavedScreen";
import Shell from "../../../components/Shell";
import { pageData } from "../../page-data";
export const dynamic = "force-dynamic";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { account, result } = await pageData();
  // In demo mode an id the sample does not know may be a segment saved in this browser, which only the browser can read.
  const model = result.ok && result.model.segments[id] ? result.model : null;
  return (
    <Shell current="segments" ownerName={result.ok ? result.model.ownerName : undefined} segmentsHref={result.ok ? result.model.segmentsHref : undefined} account={account}>
      <SavedScreen screen="segment" initial={model} id={id} />
    </Shell>
  );
}