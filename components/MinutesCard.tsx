// Job: The "23 of 25 min" card with the hatched bar and the minutes left.
export default function MinutesCard({ total, minutes }: { total: number; minutes: number }) {
  const percent = minutes > 0 ? Math.min(100, Math.round((total / minutes) * 100)) : 0;
  const left = minutes - total;
  return (
    <div className="paper pin">
      <h2>
        {total} of {minutes} min
      </h2>
      <div className="bar">
        <div style={{ width: `${percent}%` }} />
      </div>
      <strong>{left >= 0 ? `${left} min remaining` : `${-left} min over`}</strong>
    </div>
  );
}