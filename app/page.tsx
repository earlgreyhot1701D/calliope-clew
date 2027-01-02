// Job: Build a talk page: the sample speaker in demo mode, or the signed-in speaker's own talks and newest outline, inside the shell.
import BuildScreen from "../components/BuildScreen";
import EmptyState from "../components/EmptyState";
import Shell from "../components/Shell";
import { pageData } from "./page-data";
export const dynamic = "force-dynamic";
export default async function Page() {
  const { account, result } = await pageData();
  if (!result.ok) {
    return (
      <Shell current="build" account={account}>
        <main>
          <section>
            <h1>Build a talk</h1>
            <EmptyState kind={account ? "account-error" : "error"} />
          </section>
        </main>
      </Shell>
    );
  }
  return (
    <Shell current="build" ownerName={result.model.ownerName} segmentsHref={result.model.segmentsHref} account={account}>
      <BuildScreen model={result.model} />
    </Shell>
  );
}
