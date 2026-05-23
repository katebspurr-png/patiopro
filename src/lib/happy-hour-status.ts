import type { HappyHour } from "@/hooks/useHappyHours";

const DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const;

function parseTimeToMinutes(raw: string): number | null {
  const s = raw.trim().toLowerCase().replace(/\s+/g, "");
  const m = s.match(/^(\d{1,2})(?::(\d{2}))?(am|pm)?$/);
  if (!m) return null;
  let h = parseInt(m[1], 10);
  const min = m[2] ? parseInt(m[2], 10) : 0;
  const ampm = m[3];
  if (ampm === "pm" && h < 12) h += 12;
  if (ampm === "am" && h === 12) h = 0;
  if (h > 23 || min > 59) return null;
  return h * 60 + min;
}

/** Parse "4-6pm", "3pm-6pm & 9pm-close", "4:00 PM - 6:00 PM" → [start, end] minutes */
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

const DAY_ALIASES: Record<string, number> = {
  sun: 0, sunday: 0,
  mon: 1, monday: 1,
  tue: 2, tues: 2, tuesday: 2,
  wed: 3, weds: 3, wednesday: 3,
  thu: 4, thur: 4, thurs: 4, thursday: 4,
  fri: 5, friday: 5,
  sat: 6, saturday: 6,
};

/** Loose check whether the `days` string includes today */
export function daysIncludesToday(days: string | null, now: Date = new Date()): boolean {
  if (!days || !days.trim()) return true;
  const s = days.toLowerCase().trim();
  if (/(daily|every\s*day|7\s*days|all\s*week)/.test(s)) return true;
  const today = now.getDay();

  // ranges like mon-fri, tue–sat
  const rangeRe = /([a-z]{3,9})\s*[–-]\s*([a-z]{3,9})/g;
  let m: RegExpExecArray | null;
  while ((m = rangeRe.exec(s)) !== null) {
    const a = DAY_ALIASES[m[1]];
    const b = DAY_ALIASES[m[2]];
    if (a == null || b == null) continue;
    // walk from a forward through b
    let d = a;
    for (let i = 0; i < 8; i++) {
      if (d === today) return true;
      if (d === b) break;
      d = (d + 1) % 7;
    }
  }
  // individual day mentions
  const todayName = DAYS[today];
  const longName = Object.entries(DAY_ALIASES).find(([, v]) => v === today && DAYS.includes(undefined as never) === false);
  if (new RegExp(`\\b${todayName}\\w*\\b`).test(s)) return true;
  return longName ? new RegExp(`\\b${longName[0]}\\b`).test(s) : false;
}

export type HappyHourState = "live" | "soon" | "today" | "none";

export interface HappyHourStatus {
  state: HappyHourState;
  /** Minutes until start (only when state === "soon" or "today") */
  startsInMin?: number;
  /** "6PM" — end of current live window */
  endLabel?: string;
  /** "4–6PM" — formatted range for the today display */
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

export function getHappyHourStatus(
  hh: HappyHour | null | undefined,
  now: Date = new Date()
): HappyHourStatus {
  if (!hh) return { state: "none" };
  const range = parseTimeRange(hh.time_range);
  if (!range) return { state: "none" };
  if (!daysIncludesToday(hh.days, now)) return { state: "none" };

  const [start, end] = range;
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const rangeLabel = `${fmt12(start)}–${fmt12(end)}`.replace(/PM–/, "–").replace(/AM–/, "–");

  if (nowMin >= start && nowMin < end) {
    return { state: "live", endLabel: fmt12(end), rangeLabel };
  }
  const delta = start - nowMin;
  if (delta > 0 && delta <= 120) {
    return { state: "soon", startsInMin: delta, rangeLabel };
  }
  if (delta > 120 || nowMin >= end) {
    return { state: "today", startsInMin: Math.max(0, delta), rangeLabel };
  }
  return { state: "today", rangeLabel };
}

/** Build a fast lookup map keyed by patio_id. Picks the most relevant HH for today per patio. */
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
