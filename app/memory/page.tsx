// Job: The Memory page: loads the sample speaker and draws the gig stubs, plus this browser's saved talks, inside the shell.
import EmptyState from "../../components/EmptyState";
import SavedScreen from "../../components/SavedScreen";
import Shell from "../../components/Shell";
import { loadDemo } from "../../lib/ui/demo";
export default function Page() {
  const result = loadDemo();
  if (!result.ok) {
    return (
      <Shell current="memory">
        <main>
          <section>
            <h1>The Memory</h1>
            <EmptyState kind="error" />
          </section>
        </main>
      </Shell>
    );
  }
  return (
    <Shell current="memory" ownerName={result.model.ownerName} segmentsHref={result.model.segmentsHref}>
      <SavedScreen screen="memory" initial={result.model} />
    </Shell>
  );
}
