// Job: One segment up close: its exact words, the talks that used it with tally marks, and its sources, including segments saved in this browser.
import SavedScreen from "../../../components/SavedScreen";
import Shell from "../../../components/Shell";
import { loadDemo } from "../../../lib/ui/demo";
export const dynamicParams = true;
export function generateStaticParams() {
  const result = loadDemo();
  return result.ok ? result.model.allIds.map((id) => ({ id })) : [];
}
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const result = loadDemo();
  // An id the sample does not know may be a segment saved in this browser, which only the browser can read.
  const model = result.ok && result.model.segments[id] ? result.model : null;
  return (
    <Shell current="segments" ownerName={result.ok ? result.model.ownerName : undefined} segmentsHref={result.ok ? result.model.segmentsHref : undefined}>
      <SavedScreen screen="segment" initial={model} id={id} />
    </Shell>
  );
}
