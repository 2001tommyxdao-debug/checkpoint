import { KITS } from "../data/kits";

export function seedAnswers(kitKey: string, profile: string[]): Record<string, any> {
  const kit = KITS[kitKey];
  const answers: Record<string, any> = {};
  if (!kit || !Array.isArray(kit.brief)) return answers;
  for (const q of kit.brief) {
    if (q.type === "slider") {
      answers[q.id] = q.def;
    } else if (q.type === "chips") {
      if (q.single) {
        answers[q.id] = q.def;
      } else {
        const start: string[] = Array.isArray(q.def) ? [...q.def] : [];
        if (q.hobbyMap && profile.length) {
          for (const hid of profile) {
            const mapped = q.hobbyMap[hid];
            if (mapped && !start.includes(mapped)) start.push(mapped);
          }
        }
        answers[q.id] = start;
      }
    } else if (q.type === "file") {
      answers[q.id] = null;
    } else if (q.type === "city") {
      // Seeded so a zero-touch run still has a destination, and so the
      // field can tell "untouched" from "the user cleared it".
      answers[q.id] = q.def ?? "";
    } else if (q.type === "cities") {
      answers[q.id] = Array.isArray(q.def) ? [...q.def] : [];
    } else if (q.type === "dates") {
      answers[q.id] = q.def ? { ...q.def } : { start: null, nights: 7 };
    }
  }
  return answers;
}

/**
 * Questions a run cannot start without. Returns the ids that are empty.
 * Today only the Travel destination and origin qualify: everything else
 * either has a working default or is genuinely optional.
 */
export function missingRequired(kitKey: string, answers: Record<string, any>): string[] {
  const kit = KITS[kitKey];
  if (!kit || !Array.isArray(kit.brief)) return [];
  const missing: string[] = [];
  for (const q of kit.brief) {
    if (q.optional) continue;
    if (q.type === "city") {
      const v = answers[q.id];
      if (typeof v !== "string" || !v.trim()) missing.push(q.id);
    } else if (q.type === "chips" && q.single) {
      // A single-select chip question with a cleared free-type box has no
      // answer at all, which the run cannot proceed on.
      const v = answers[q.id];
      if (typeof v !== "string" || !v.trim()) missing.push(q.id);
    }
  }
  return missing;
}

export function kitHasBrief(kitKey: string): boolean {
  const kit = KITS[kitKey];
  return !!(kit && Array.isArray(kit.brief) && kit.brief.length);
}