import type { PlanEvent, SavedPlan } from "../types";
import { awayWindows, ignoredTripIds, reconcile, type Adaptation, type AwayWindow } from "./planConflicts";

export const KIT_DOT: Record<string, string> = {
  travel: "#F0A867",
  kitchen: "#D4B483",
  money: "#7FB5B5",
  papertrail: "#C98F8F",
  fitness: "#9BC49A",
  hustle: "#A8B5E0",
  career: "#C9A7E0",
  __custom: "#8A8578",
};

export function dotColor(kit: string): string {
  return KIT_DOT[kit] || KIT_DOT.__custom;
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

export function isoOf(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export type MonthCell = {
  date: Date;
  iso: string;
  inMonth: boolean;
  isToday: boolean;
};

export function buildMonthCells(year: number, month: number): MonthCell[] {
  const first = new Date(year, month, 1);
  // Monday-first offset: getDay() gives 0=Sun..6=Sat; we want Mon=0..Sun=6
  const dow = (first.getDay() + 6) % 7;
  const start = new Date(year, month, 1 - dow);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const cells: MonthCell[] = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    cells.push({
      date: d,
      iso: isoOf(d),
      inMonth: d.getMonth() === month,
      isToday: d.getTime() === today.getTime(),
    });
  }
  return cells;
}

export type LiveEvent = PlanEvent & { planId: string };

function rawEventsAcross(plans: SavedPlan[]): LiveEvent[] {
  const out: LiveEvent[] = [];
  for (const p of plans) {
    for (const ev of p.events ?? []) {
      if (ev.removed) continue;
      out.push({ ...ev, planId: p.id });
    }
  }
  return out;
}

/**
 * What actually happens, once the plans have been read against each other.
 * A trip claims its days, and the other kits' events inside those days are
 * rewritten or cleared rather than double-booked. See lib/planConflicts.
 */
export function liveEventsWithAdaptations(
  plans: SavedPlan[],
  /** Trip ids the user asked us to leave alone. */
  ignored?: Record<string, "kept" | "ignored">,
): {
  events: LiveEvent[];
  adaptations: Adaptation[];
  windows: AwayWindow[];
} {
  const windows = awayWindows(plans);
  return { ...reconcile(rawEventsAcross(plans), windows, ignoredTripIds(ignored)), windows };
}

export function sortEventsForDay(events: PlanEvent[]): PlanEvent[] {
  return [...events].sort((a, b) => {
    if (a.allDay && !b.allDay) return -1;
    if (!a.allDay && b.allDay) return 1;
    const ah = (a.hour ?? 0) * 60 + (a.minute ?? 0);
    const bh = (b.hour ?? 0) * 60 + (b.minute ?? 0);
    return ah - bh;
  });
}

export function formatDayLong(d: Date): string {
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  return `${days[d.getDay()]}, ${d.getDate()} ${months[d.getMonth()]}`;
}

export function formatMonthYear(year: number, month: number): string {
  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  return `${months[month]} ${year}`;
}

export function formatTime(ev: PlanEvent): string {
  if (ev.allDay) return "ALL DAY";
  const h = pad(ev.hour ?? 0);
  const m = pad(ev.minute ?? 0);
  return `${h}:${m}`;
}