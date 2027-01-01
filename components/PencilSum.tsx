// Job: The pencil sum, for example "4 + 6 + 5 + 3 + 5 = 23 min", added up from the picked segments.
export default function PencilSum({ minutes }: { minutes: number[] }) {
  const total = minutes.reduce((sum, m) => sum + m, 0);
  return (
    <div className="sum">
      {minutes.join(" + ")} = <u>{total} min</u>
    </div>
  );
}