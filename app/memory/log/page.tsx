// Job: The Log a gig page: the shell around the form, with The Memory as the current nav item, in demo or signed-in mode.
import LogGig from "../../../components/LogGig";
import Shell from "../../../components/Shell";
import { pageData } from "../../page-data";
export const dynamic = "force-dynamic";
export default async function Page() {
  const { account, result } = await pageData();
  return (
    <Shell current="memory" ownerName={result.ok ? result.model.ownerName : undefined} segmentsHref={result.ok ? result.model.segmentsHref : undefined} account={account}>
      <LogGig />
    </Shell>
  );
}
