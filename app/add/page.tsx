// Job: The Add a talk page: the shell around the drop, paste, propose, edit and confirm screen, in demo or signed-in mode.
import AddTalkScreen from "../../components/AddTalkScreen";
import Shell from "../../components/Shell";
import { pageData } from "../page-data";
export const dynamic = "force-dynamic";
export default async function Page() {
  const { account, result } = await pageData();
  return (
    <Shell current="add" ownerName={result.ok ? result.model.ownerName : undefined} segmentsHref={result.ok ? result.model.segmentsHref : undefined} account={account}>
      <AddTalkScreen />
    </Shell>
  );
}
