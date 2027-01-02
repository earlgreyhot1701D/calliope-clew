// Job: The Memory page: the gig stubs of the sample speaker plus this browser's saves in demo mode, or the signed-in speaker's own gigs.
import EmptyState from "../../components/EmptyState";
import SavedScreen from "../../components/SavedScreen";
import Shell from "../../components/Shell";
import { pageData } from "../page-data";
export const dynamic = "force-dynamic";
export default async function Page() {
  const { account, result } = await pageData();
  if (!result.ok) {
    return (
      <Shell current="memory" account={account}>
        <main>
          <section>
            <h1>The Memory</h1>
            <EmptyState kind={account ? "account-error" : "error"} />
          </section>
        </main>
      </Shell>
    );
  }
  return (
    <Shell current="memory" ownerName={result.model.ownerName} segmentsHref={result.model.segmentsHref} account={account}>
      <SavedScreen screen="memory" initial={result.model} />
    </Shell>
  );
}
