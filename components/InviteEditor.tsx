// Job: The yellow sticky note as an editable invite: event, minutes, audience, time of day, only-from, anything else, and the Build it stamp.
'use client';
import { TIME_OPTIONS } from "../lib/invite-form.js";

export type InviteForm = { event: string; minutes: string; audience: string; timeOfDay: string; notes: string; onlyTalkId: string };
type Props = {
  form: InviteForm;
  errors: Record<string, string>;
  talks: Array<{ id: string; title: string }>;
  building: boolean;
  onChange: (field: keyof InviteForm, value: string) => void;
  onBuild: () => void;
};

export default function InviteEditor({ form, errors, talks, building, onChange, onBuild }: Props) {
  const timeOptions = TIME_OPTIONS.includes(form.timeOfDay) || form.timeOfDay === "" ? TIME_OPTIONS : [form.timeOfDay, ...TIME_OPTIONS];
  const problem = (field: string) => (errors[field] ? <small className="flag" role="alert" id={`invite-${field}-error`}>{errors[field]}</small> : null);
  const aria = (field: string) => ({ "aria-invalid": errors[field] ? true : undefined, "aria-describedby": errors[field] ? `invite-${field}-error` : undefined });
  return (
    <div className="paper note pin">
      <h2>The invite</h2>
      <label className="field">
        <span>Event</span>
        <input value={form.event} onChange={(e) => onChange("event", e.target.value)} {...aria("event")} />
        {problem("event")}
      </label>
      <label className="field">
        <span>Minutes</span>
        <input inputMode="numeric" value={form.minutes} onChange={(e) => onChange("minutes", e.target.value)} {...aria("minutes")} />
        {problem("minutes")}
      </label>
      <label className="field">
        <span>Audience</span>
        <input value={form.audience} onChange={(e) => onChange("audience", e.target.value)} {...aria("audience")} />
        {problem("audience")}
      </label>
      <label className="field">
        <span>Time of day</span>
        <select value={form.timeOfDay} onChange={(e) => onChange("timeOfDay", e.target.value)} {...aria("timeOfDay")}>
          {form.timeOfDay === "" ? <option value="">Not set</option> : null}
          {timeOptions.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
        {problem("timeOfDay")}
      </label>
      {talks.length >= 2 ? (
        <label className="field">
          <span>Only from</span>
          <select value={form.onlyTalkId} onChange={(e) => onChange("onlyTalkId", e.target.value)} {...aria("onlyTalkId")}>
            <option value="">All my talks</option>
            {talks.map((talk) => (
              <option key={talk.id} value={talk.id}>
                {talk.title}
              </option>
            ))}
          </select>
          {problem("onlyTalkId")}
        </label>
      ) : null}
      <label className="field">
        <span>Anything else</span>
        <textarea rows={2} value={form.notes} onChange={(e) => onChange("notes", e.target.value)} {...aria("notes")} />
        {problem("notes")}
      </label>
      <button type="button" className="stamp buildit" disabled={building} aria-busy={building} onClick={onBuild}>
        {building ? "Pinning your cards..." : "Build it"}
      </button>
    </div>
  );
}
