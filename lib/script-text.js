// Job: Build the Copy as script text and the download file name from an outline, by code with no model call.
/**
 * @param {{invite: {event: string, audience: string, timeOfDay: string}, rows: Array<{title: string, minutes: number, text: string, why: string}>, gaps: string[], total: number, minutes: number}} outline
 * @returns {string}
 */
export function scriptText({ invite, rows, gaps, total, minutes }) {
  const headline = [invite.audience, invite.timeOfDay, `${minutes} min`].filter((part) => part && part.trim() !== '').join(' · ');
  const parts = [`# ${invite.event}`, headline];
  rows.forEach((row, i) => {
    parts.push('', `## ${i + 1}. ${row.title} (${row.minutes} min)`, row.text, '', `Why this one: ${row.why}`);
  });
  for (const topic of gaps) parts.push('', `## To write: ${topic}`);
  parts.push('', `Total: ${total} min of ${minutes}`);
  return `${parts.join('\n')}\n`;
}

/** A safe file name from the event: lower-case letters, digits and hyphens, at most 40 characters, then "-outline.md". */
export function downloadName(event) {
  const slug = event.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/g, '');
  return `${slug === '' ? 'outline' : slug}-outline.md`;
}
