// Job: One dashed gap card that says plainly what the speaker has nothing on yet, with the "Add a segment" button.
import NotBuiltButton from "./NotBuiltButton";

const lowerFirst = (text: string) => (text ? text.charAt(0).toLowerCase() + text.slice(1) : text);

export default function GapCard({ topic }: { topic: string }) {
  return (
    <div className="paper pin gap">
      <h3>
        <span className="sr">Gap: </span>
        Nothing on {lowerFirst(topic)} yet.
      </h3>
      <NotBuiltButton title="Add a segment" body="Writing your own segment arrives in a later block. Nothing was saved.">
        Add a segment
      </NotBuiltButton>
    </div>
  );
}