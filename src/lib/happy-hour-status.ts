import type { HappyHour } from "@/hooks/useHappyHours";

const DAY_ALIASES: Record<string, number> = {
  sun: 0, sunday: 0,
  mon: 1, monday: 1,
  tue: 2, tues: 2, tuesday: 2,
  wed: 3, weds: 3, wednesday: 3,
  thu: 4, thur: 4, thurs: 4, thursday: 4,
  fri: 5, friday: 5,
  sat: 6, saturday: 6,
};

function parseTimeToMinutes(raw: string): number | null {
  const s = raw.trim().toLowerCase().replace(/\s+/g, "");
  const m = s.match(/^(\d{1,2})(?::(\d{2}))?(?::\d{2})?(am|pm)?$/);
  if (!m) return null;
  let h = parseInt(m[1], 10);
  const min = m[2] ? parseInt(m[2], 10) : 0;
  const ampm = m[3];
  if (ampm === "pm" && h < 12) h += 12;
  if (ampm === "am" && h === 12) h = 0;
  if (h > 23 || min > 59) return null;
  return h * 60 + min;
}

/** Legacy: parse "4-6pm", "3pm-6pm & 9pm-close" → [start, end] minutes. */
export function parseTimeRange(range: string | null): [number, number] | null {
  if (!range) return null;
  const first = range.split(/&|,|\s+and\s+/i)[0].trim();
  const dash = first.match(/^(.+?)\s*[–-]\s*(.+?)$/);
  if (!dash) return null;
  let [, left, right] = dash;
  left = left.trim();
  right = right.trim().replace(/close/i, "11:59pm");
  const ampmRe = /(am|pm)/i;
  if (!ampmRe.test(left) && ampmRe.test(right)) {
    const m = right.match(ampmRe)!;
    left = left + m[1].toLowerCase();
  }
  const start = parseTimeToMinutes(left);
  let end = parseTimeToMinutes(right);
  if (start == null || end == null) return null;
  if (end <= start) end += 24 * 60;
  return [start, end];
}

/** Expand a days string ("Mon–Fri", "Daily", "Wed–Sun", "Mon") to day indices [0..6]. */
export function expandDaysToIndices(days: string | null | undefined): number[] {
  if (!days) return [];
  const s = days.toLowerCase().trim();
  if (!s || s === "tbc") return [];
  if (/(daily|every\s*day|7\s*days|all\s*week)/.test(s)) return [0, 1, 2, 3, 4, 5, 6];

  const set = new Set<number>();
  // ranges first (mon–fri, tue-sat, wed–sun)
  const rangeRe = /([a-z]{3,9})\s*[–-]\s*([a-z]{3,9})/g;
  let m: RegExpExecArray | null;
  let consumed = s;
  while ((m = rangeRe.exec(s)) !== null) {
    const a = DAY_ALIASES[m[1]];
    const b = DAY_ALIASES[m[2]];
    if (a == null || b == null) continue;
    let d = a;
    for (let i = 0; i < 8; i++) {
      set.add(d);
      if (d === b) break;
      d = (d + 1) % 7;
    }
    consumed = consumed.replace(m[0], " ");
  }
  // standalone day mentions
  for (const [alias, idx] of Object.entries(DAY_ALIASES)) {
    if (new RegExp(`\\b${alias}\\b`).test(consumed)) set.add(idx);
  }
  return [...set].sort();
}

export function daysIncludesToday(days: string | null, now: Date = new Date()): boolean {
  const idx = expandDaysToIndices(days);
  if (idx.length === 0) return false;
  return idx.includes(now.getDay());
}

/** Convert a "HH:MM" or "HH:MM:SS" Postgres time string to minutes since midnight. */
function pgTimeToMinutes(t: string | null | undefined): number | null {
  if (!t) return null;
  const m = t.match(/^(\d{1,2}):(\d{2})/);
  if (!m) return null;
  return parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
}

/** Returns [startMin, endMin] preferring structured start_time/end_time, falling back to time_range. */
export function getHappyHourWindow(hh: HappyHour): [number, number] | null {
  const s = pgTimeToMinutes(hh.start_time);
  const e0 = pgTimeToMinutes(hh.end_time);
  if (s != null && e0 != null) {
    let e = e0;
    if (e <= s) e += 24 * 60; // crosses midnight (e.g. Bar Sofia 20:00–00:00)
    return [s, e];
  }
  return parseTimeRange(hh.time_range);
}

export type HappyHourState = "live" | "soon" | "today" | "none";

export interface HappyHourStatus {
  state: HappyHourState;
  /** Minutes until start (only when state === "soon" or "today") */
  startsInMin?: number;
  /** "6PM" — end of current live window */
  endLabel?: string;
  /** "4–6PM" — formatted range */
  rangeLabel?: string;
}

function fmt12(min: number): string {
  let m = ((min % (24 * 60)) + 24 * 60) % (24 * 60);
  const h24 = Math.floor(m / 60);
  const mm = m % 60;
  const ampm = h24 >= 12 ? "PM" : "AM";
  const h = h24 % 12 || 12;
  return mm === 0 ? `${h}${ampm}` : `${h}:${mm.toString().padStart(2, "0")}${ampm}`;
}

/** Strip the AM/PM from the start when both halves match (e.g. "4PM–6PM" → "4–6PM"). */
function compactRange(start: number, end: number): string {
  const a = fmt12(start);
  const b = fmt12(end);
  const aSuffix = a.endsWith("AM") ? "AM" : "PM";
  const bSuffix = b.endsWith("AM") ? "AM" : "PM";
  if (aSuffix === bSuffix) return `${a.slice(0, -2)}–${b}`;
  return `${a}–${b}`;
}

export function getHappyHourStatus(
  hh: HappyHour | null | undefined,
  now: Date = new Date()
): HappyHourStatus {
  if (!hh) return { state: "none" };
  if (hh.status === "tbc") return { state: "none" };

  const win = getHappyHourWindow(hh);
  if (!win) return { state: "none" };

  const dayIdx = expandDaysToIndices(hh.days);
  const today = now.getDay();
  const yesterday = (today + 6) % 7;
  if (dayIdx.length === 0) return { state: "none" };

  const [start, end] = win;
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const rangeLabel = compactRange(start, end);

  // Live if today's window contains now, OR yesterday's window wraps into today
  if (dayIdx.includes(today) && nowMin >= start && nowMin < end) {
    return { state: "live", endLabel: fmt12(end % (24 * 60)), rangeLabel };
  }
  if (end > 24 * 60 && dayIdx.includes(yesterday) && nowMin + 24 * 60 < end) {
    return { state: "live", endLabel: fmt12(end % (24 * 60)), rangeLabel };
  }

  if (!dayIdx.includes(today)) {
    return { state: "today", rangeLabel };
  }

  const delta = start - nowMin;
  if (delta > 0 && delta <= 120) {
    return { state: "soon", startsInMin: delta, rangeLabel };
  }
  return { state: "today", startsInMin: Math.max(0, delta), rangeLabel };
}

/** Build a fast lookup keyed by patio_id. Picks the most relevant HH per patio. */
export function buildHappyHourStatusMap(
  happyHours: HappyHour[] | undefined,
  now: Date = new Date()
): Record<string, HappyHourStatus> {
  const byPatio: Record<string, HappyHour[]> = {};
  (happyHours ?? []).forEach((hh) => {
    if (!hh.patio_id) return;
    (byPatio[hh.patio_id] ||= []).push(hh);
  });
  const out: Record<string, HappyHourStatus> = {};
  const rank = (s: HappyHourState) =>
    s === "live" ? 0 : s === "soon" ? 1 : s === "today" ? 2 : 3;
  for (const [pid, list] of Object.entries(byPatio)) {
    let best: HappyHourStatus = { state: "none" };
    for (const hh of list) {
      const st = getHappyHourStatus(hh, now);
      if (rank(st.state) < rank(best.state)) best = st;
      else if (
        st.state === "soon" &&
        best.state === "soon" &&
        (st.startsInMin ?? Infinity) < (best.startsInMin ?? Infinity)
      ) {
        best = st;
      }
    }
    if (best.state !== "none") out[pid] = best;
  }
  return out;
}
