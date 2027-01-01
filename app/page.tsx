// Job: Build a talk page: loads the sample speaker and invite and draws the saved outline inside the shell.
import BuildScreen from "../components/BuildScreen";
import EmptyState from "../components/EmptyState";
import Shell from "../components/Shell";
import { loadDemo } from "../lib/ui/demo";

export default function Page() {
  const result = loadDemo();
  if (!result.ok) {
    return (
      <Shell current="build">
        <main>
          <section>
            <h1>Build a talk</h1>
            <EmptyState kind="error" />
          </section>
        </main>
      </Shell>
    );
  }
  return (
    <Shell current="build" ownerName={result.model.ownerName} segmentsHref={result.model.segmentsHref}>
      <BuildScreen model={result.model} />
    </Shell>
  );
}