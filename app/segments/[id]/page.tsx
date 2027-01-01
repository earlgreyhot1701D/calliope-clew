// Job: One segment up close: its exact words, the talks that used it with tally marks, and its sources.
import { notFound } from "next/navigation";
import EmptyState from "../../../components/EmptyState";
import SegmentScreen from "../../../components/SegmentScreen";
import Shell from "../../../components/Shell";
import { loadDemo } from "../../../lib/ui/demo";

export const dynamicParams = false;

export function generateStaticParams() {
  const result = loadDemo();
  return result.ok ? result.model.allIds.map((id) => ({ id })) : [];
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const result = loadDemo();
  if (!result.ok) {
    return (
      <Shell current="segments">
        <main>
          <section>
            <h1>Segments</h1>
            <EmptyState kind="error" />
          </section>
        </main>
      </Shell>
    );
  }
  if (!result.model.segments[id]) notFound();
  return (
    <Shell current="segments" ownerName={result.model.ownerName} segmentsHref={result.model.segmentsHref}>
      <SegmentScreen model={result.model} id={id} />
    </Shell>
  );
}