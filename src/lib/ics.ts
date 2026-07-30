import type { PlanEvent, SavedPlan } from "../types";
import { showToast } from "../components/checkpoint/Toast";
import { generatePlanEvents } from "./planEvents";
import { awayWindows, ignoredTripIds, reconcile } from "./planConflicts";
import { useStore } from "../state/store";

function pad(n: number) { return String(n).padStart(2, "0"); }
function fmtDate(d: Date) { return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`; }
function fmtDT(d: Date) { return `${fmtDate(d)}T${pad(d.getHours())}${pad(d.getMinutes())}00`; }
function sani(s: string) {
  return s.replace(/[,;]/g, " ").replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim();
}

function parseISO(date: string): Date {
  const [y, m, d] = date.split("-").map((n) => parseInt(n, 10));
  return new Date(y, (m || 1) - 1, d || 1);
}

function renderEvents(
  events: PlanEvent[],
  planKey: string,
  startIndex = 0,
): string[] {
  const lines: string[] = [];
  const now = Date.now();
  events.forEach((ev, i) => {
    const day = parseISO(ev.date);
    lines.push("BEGIN:VEVENT");
    lines.push(`UID:${ev.id || `cp-${planKey}-${now}-${startIndex + i}`}@checkpoint.local`);
    lines.push(`DTSTAMP:${fmtDT(new Date())}`);
    if (ev.allDay) {
      const endDay = new Date(day);
      endDay.setDate(endDay.getDate() + 1);
      lines.push(`DTSTART;VALUE=DATE:${fmtDate(day)}`);
      lines.push(`DTEND;VALUE=DATE:${fmtDate(endDay)}`);
    } else {
      const start = new Date(day);
      start.setHours(ev.hour ?? 9, ev.minute ?? 0, 0, 0);
      const end = new Date(start.getTime() + (ev.duration || 1) * 60 * 60 * 1000);
      lines.push(`DTSTART:${fmtDT(start)}`);
      lines.push(`DTEND:${fmtDT(end)}`);
    }
    lines.push(`SUMMARY:${sani(ev.title)}`);
    lines.push(`DESCRIPTION:${sani(ev.desc)}`);
    lines.push("END:VEVENT");
  });
  return lines;
}

function download(text: string, filename: string) {
  const blob = new Blob([text], { type: "text/calendar" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportICS(plan: SavedPlan, S: any) {
  const stored: PlanEvent[] =
    Array.isArray(plan.events) && plan.events.length > 0
      ? plan.events
      : generatePlanEvents(plan, S);
  const windows = awayWindows(Array.isArray(S?.saved) ? S.saved : []);
  const ignored = ignoredTripIds(useStore.getState().tripAdaptations);
  const events = reconcile(stored.filter((e) => !e.removed), windows, ignored).events;
  if (events.length === 0) {
    showToast("Nothing to export.");
    return;
  }
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Checkpoint//v0//EN",
    ...renderEvents(events, plan.kitKey),
    "END:VCALENDAR",
  ];
  download(lines.join("\r\n"), `checkpoint-${plan.kitKey}-plan.ics`);
  showToast(`${events.length} events. Open the file and they land on your calendar.`);
}

export function exportAllICS(plans: SavedPlan[]) {
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Checkpoint//v0//EN",
    "X-WR-CALNAME:Checkpoint",
  ];
  let total = 0;
  let idx = 0;
  // The export has to agree with what the calendar screen shows, so it goes
  // through the same cross-plan reconciliation. See lib/planConflicts.
  const windows = awayWindows(plans);
  const ignored = ignoredTripIds(useStore.getState().tripAdaptations);
  for (const plan of plans) {
    const stored: PlanEvent[] =
      Array.isArray(plan.events) && plan.events.length > 0
        ? plan.events
        : generatePlanEvents(plan, {
            kit: plan.kitKey,
            answers: plan.answers ?? {},
            profile: [],
            prefs: {},
            saved: plans,
            aboutMe: useStore.getState().aboutMe,
          });
    const events = reconcile(stored.filter((e) => !e.removed), windows, ignored).events;
    if (events.length === 0) continue;
    lines.push(...renderEvents(events, plan.kitKey, idx));
    total += events.length;
    idx += events.length;
  }
  if (total === 0) {
    showToast("Nothing to export.");
    return;
  }
  lines.push("END:VCALENDAR");
  download(lines.join("\r\n"), "checkpoint-schedule.ics");
  showToast(`${total} events across your plans. Open the file to import.`);
}