// Job: Build a talk page (shell only for now; the screen body is added in a later step of Block 3).
import Shell from "../components/Shell";

export default function Page() {
  return (
    <Shell current="build" ownerName="Dana Okafor">
      <main>
        <section>
          <h1>Your outline</h1>
        </section>
      </main>
    </Shell>
  );
}