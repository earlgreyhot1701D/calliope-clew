// Job: Draw a rating as tally marks with a small visible "<n> of 5" label (read once by screen readers), or "New" when there is no rating.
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
    <span className="tally-group">
      <span className={`tally t${mark}`}>
        <span className="sr">{mark} of 5</span>
      </span>
      <span className="tally-label" aria-hidden="true">
        {mark} of 5
      </span>
    </span>
  );
}
