// Job: The sign-in page: the shell around the sticky note; a speaker who is already signed in goes straight to Build a talk.
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Shell from "../../components/Shell";
import SignInNote from "../../components/SignInNote";
import { speakerOf } from "../../server/session.js";
export const dynamic = "force-dynamic";
export default async function Page() {
  const speaker = await speakerOf(await cookies());
  if (speaker) redirect("/");
  return (
    <Shell current={null}>
      <main>
        <aside>
          <SignInNote />
        </aside>
        <section>
          <h1>Sign in</h1>
          <div className="paper pin">
            <p>Signed in, the talks, gigs and outlines you save stay with your account and only you can see them.</p>
            <p>No account? The demo works without one, with a sample speaker. Saves in the demo stay in this browser.</p>
          </div>
        </section>
      </main>
    </Shell>
  );
}
