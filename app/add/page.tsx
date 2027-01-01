// Job: The Add a talk page: the shell around the drop, paste, propose, edit and confirm screen.
import AddTalkScreen from "../../components/AddTalkScreen";
import Shell from "../../components/Shell";
import { loadDemo } from "../../lib/ui/demo";
export default function Page() {
  const result = loadDemo();
  return (
    <Shell current="add" ownerName={result.ok ? result.model.ownerName : undefined} segmentsHref={result.ok ? result.model.segmentsHref : undefined}>
      <AddTalkScreen />
    </Shell>
  );
}
