// Job: The /segments address: goes to the first live segment, or shows a written empty state when there is none.
import { redirect } from "next/navigation";
import EmptyState from "../../components/EmptyState";
import Shell from "../../components/Shell";
import { pageData } from "../page-data";
export const dynamic = "force-dynamic";
export default async function Page() {
  const { account, result } = await pageData();
  if (result.ok && result.model.liveIds.length > 0) redirect(result.model.segmentsHref);
  return (
    <Shell current="segments" ownerName={result.ok ? result.model.ownerName : undefined} account={account}>
      <main>
        <section>
          <h1>Segments</h1>
          <EmptyState kind={result.ok ? "no-segments" : account ? "account-error" : "error"} />
        </section>
      </main>
    </Shell>
  );
}
