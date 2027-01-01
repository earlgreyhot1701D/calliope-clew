// Job: The Log a gig page: the shell around the form, with The Memory as the current nav item.
import LogGig from "../../../components/LogGig";
import Shell from "../../../components/Shell";
import { loadDemo } from "../../../lib/ui/demo";
export default function Page() {
  const result = loadDemo();
  return (
    <Shell current="memory" ownerName={result.ok ? result.model.ownerName : undefined} segmentsHref={result.ok ? result.model.segmentsHref : undefined}>
      <LogGig />
    </Shell>
  );
}
