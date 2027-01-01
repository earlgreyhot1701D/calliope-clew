// Job: Draw a rating as tally marks with a visually hidden "<n> of 5" label, or "New" when there is no rating.
export default function Tally({ mark }: { mark: number | null }) {
  if (mark === null) return <>New</>;
  return (
    <span className={`tally t${mark}`}>
      <span className="sr">{mark} of 5</span>
    </span>
  );
}