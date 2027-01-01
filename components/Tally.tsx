// Job: Draw a rating as tally marks with a visually hidden "<n> of 5" label, or "New" when there is no rating.
export default function Tally({ mark }: { mark: number | null }) {
  if (mark === null) {
    return (
      <span>
        <span aria-hidden="true">New</span>
        <span className="sr">Not rated yet</span>
      </span>
    );
  }
  return (
    <span className={`tally t${mark}`}>
      <span className="sr">{mark} of 5</span>
    </span>
  );
}
