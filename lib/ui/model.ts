// Job: Validate an export with the contract and turn it into the plain view data the three screens draw.
import { createProblems, validateExportFile, validateInvite } from "../../contract/index.js";
import { average, markFor, averageWords } from "./tally";
import { newestFirst, shortDate, stubNumber } from "./dates";
import { createHistory } from "../history.js";
import { dateOptions } from "../memory-filter.js";

type Row = Record<string, any>;

export type PickView = { number: number; segmentId: string; title: string; minutes: number; why: string; mark: number | null };
export type GigView = { id: string; venue: string; date: string; dateText: string; minutes: number | null; audience: string | null; note: string; mark: number | null; stub: string };
export type UsedView = { gigId: string; venue: string; dateText: string; mark: number | null };
export type SourceView = { title: string; citation: string; checkedText: string };
export type SegmentView = {
  id: string;
  title: string;
  paragraphs: string[];
  minutes: number;
  retired: boolean;
  talkTitle: string;
  talkId: string;
  versionNumber: number;
  hasEarlierVersion: boolean;
  earlier: { title: string; averageText: string | null; mark: number | null; gigs: number } | null;
  used: UsedView[];
  averageText: string | null;
  mark: number | null;
  sources: SourceView[];
  position: number | null;
  previousId: string | null;
  nextId: string | null;
};
export type Model = {
  ownerName: string;
  invite: { event: string; audience: string; timeOfDay: string; minutes: number };
  talkCount: number;
  outline: null | { id: string; picks: PickView[]; gaps: string[]; total: number };
  gigs: GigView[];
  dateOptions: Array<{ value: string; label: string }>;
  audienceOptions: string[];
  groups: Array<{ talkTitle: string; segments: Array<{ id: string; title: string }> }>;
  liveIds: string[];
  segments: Record<string, SegmentView>;
  allIds: string[];
  segmentsHref: string;
};
export type ModelResult = { ok: true; model: Model } | { ok: false; problems: string[] };

const list = (value: unknown): Row[] => (Array.isArray(value) ? (value as Row[]) : []);

export function buildModel(exportFile: unknown, invite: unknown): ModelResult {
  const checked = validateExportFile(exportFile);
  const inviteProblems = createProblems();
  validateInvite(invite, inviteProblems);
  const problems = [
    ...checked.problems.filter((p: Row) => p.severity === "error").map((p: Row) => `${p.path} ${p.code}`),
    ...inviteProblems.errors().map((p: Row) => `${p.path} ${p.code}`),
  ];
  if (problems.length > 0) return { ok: false, problems };

  const data = exportFile as Row;
  const inv = invite as Row;
  const talks = list(data.talks);
  const versions = list(data.versions);
  const gigsRaw = list(data.gigs);
  const segmentsRaw = list(data.segments);

  // Ratings and gigs carry up a segment's replaces chain while its wording is unchanged (lib/history.js).
  const history = createHistory(data as { segments: Row[]; segmentRatings: Row[] });
  const ratingsOf = (segmentId: string): Row[] => history.ratingRows(segmentId);
  const markOf = (segmentId: string) => markFor(average(ratingsOf(segmentId).map((r) => r.rating)));

  // Stub numbers: chronological rank across all gigs, oldest = 1.
  const oldestFirst = [...gigsRaw].sort((a, b) => newestFirst(b as any, a as any));
  const rank = new Map<string, number>(oldestFirst.map((g, i) => [g.id as string, i + 1]));
  const gigs: GigView[] = [...gigsRaw].sort((a, b) => newestFirst(a as any, b as any)).map((g) => ({
    id: g.id, venue: g.venue, date: g.date, dateText: shortDate(g.date), minutes: typeof g.minutes === "number" ? g.minutes : null, audience: typeof g.audience === "string" ? g.audience : null,
    note: g.note ?? "", mark: typeof g.rating === "number" ? g.rating : null, stub: stubNumber(rank.get(g.id) ?? 0),
  }));
  const gigById = new Map<string, Row>(gigsRaw.map((g) => [g.id, g]));

  // A segment is live when it is not retired and belongs to the latest version of its talk.
  const versionById = new Map<string, Row>(versions.map((v) => [v.id, v]));
  const latestByTalk = new Map<string, Row>();
  for (const v of versions) {
    const best = latestByTalk.get(v.talkId);
    if (!best || v.number > best.number) latestByTalk.set(v.talkId, v);
  }
  const talkTitle = new Map<string, string>(talks.map((t) => [t.id, t.title]));
  const isLive = (s: Row) => !s.retired && latestByTalk.get(versionById.get(s.versionId)?.talkId)?.id === s.versionId;
  const groups = talks
    .map((t) => ({
      talkTitle: t.title as string,
      segments: segmentsRaw.filter((s) => isLive(s) && versionById.get(s.versionId)?.talkId === t.id).map((s) => ({ id: s.id as string, title: s.title as string })),
    }))
    .filter((g) => g.segments.length > 0);
  const liveIds = groups.flatMap((g) => g.segments.map((s) => s.id));

  const sourcesBySegment = new Map<string, Row[]>();
  for (const s of list(data.sources)) sourcesBySegment.set(s.segmentId, [...(sourcesBySegment.get(s.segmentId) ?? []), s]);

  const segments: Record<string, SegmentView> = {};
  for (const s of segmentsRaw) {
    const given = ratingsOf(s.id);
    const used: UsedView[] = [...new Set(given.map((r) => r.gigId as string))]
      .map((gigId) => gigById.get(gigId))
      .filter((g): g is Row => Boolean(g))
      .sort((a, b) => newestFirst(a as any, b as any))
      .map((g) => ({
        gigId: g.id as string,
        venue: g.venue as string,
        dateText: shortDate(g.date),
        mark: (given.find((r) => r.gigId === g.id)?.rating ?? null) as number | null,
      }));
    const avg = average(given.map((r) => r.rating));
    const before = history.earlier(s.id);
    const beforeAvg = before ? average(before.ratings) : null;
    const at = liveIds.indexOf(s.id);
    segments[s.id] = {
      id: s.id,
      title: s.title,
      paragraphs: String(s.text).split("\n\n"),
      minutes: s.minutes,
      retired: Boolean(s.retired),
      talkTitle: talkTitle.get(versionById.get(s.versionId)?.talkId) ?? "",
      talkId: versionById.get(s.versionId)?.talkId ?? "",
      versionNumber: versionById.get(s.versionId)?.number ?? 1,
      hasEarlierVersion: versions.some((v) => v.talkId === versionById.get(s.versionId)?.talkId && v.number < (versionById.get(s.versionId)?.number ?? 1)),
      earlier: before ? { title: before.title, averageText: beforeAvg === null ? null : averageWords(beforeAvg), mark: markFor(beforeAvg), gigs: before.gigs } : null,
      used,
      averageText: avg === null ? null : averageWords(avg),
      mark: markFor(avg),
      sources: (sourcesBySegment.get(s.id) ?? []).map((src) => ({ title: src.title, citation: src.citation, checkedText: shortDate(src.checkedOn) })),
      position: at >= 0 ? at + 1 : null,
      previousId: at >= 0 ? liveIds[(at + liveIds.length - 1) % liveIds.length] : null,
      nextId: at >= 0 ? liveIds[(at + 1) % liveIds.length] : null,
    };
  }

  const saved = list(data.outlines).find((o) => o.invite?.event === inv.event && o.invite?.minutes === inv.minutes);
  let outline: Model["outline"] = null;
  if (saved) {
    const picks: PickView[] = [];
    for (const p of list(saved.picks)) {
      const seg = segments[p.segmentId];
      if (!seg) continue;
      picks.push({ number: picks.length + 1, segmentId: seg.id, title: seg.title, minutes: seg.minutes, why: p.why, mark: markOf(seg.id) });
    }
    outline = { id: saved.id as string, picks, gaps: list(saved.gaps).map((g) => g.topic as string), total: picks.reduce((sum, p) => sum + p.minutes, 0) };
  }

  const unique = (values: string[]) => [...new Set(values)];
  return {
    ok: true,
    model: {
      ownerName: data.owner.displayName,
      invite: { event: inv.event, audience: inv.audience, timeOfDay: inv.timeOfDay, minutes: inv.minutes },
      talkCount: talks.length,
      outline,
      gigs,
      dateOptions: dateOptions(gigs.map((g) => g.date)),
      audienceOptions: unique(gigs.flatMap((g) => (g.audience ? [g.audience] : []))),
      groups,
      liveIds,
      segments,
      allIds: segmentsRaw.map((s) => s.id as string),
      segmentsHref: liveIds.length > 0 ? `/segments/${liveIds[0]}` : "/segments",
    },
  };
}