// Job: The written "not found" page, shown inside the shell for any address that is not on the board.
import EmptyState from "../components/EmptyState";
import Shell from "../components/Shell";

export default function NotFound() {
  return (
    <Shell current={null}>
      <main>
        <section>
          <h1>Not found</h1>
          <EmptyState kind="not-found" />
        </section>
      </main>
    </Shell>
  );
}