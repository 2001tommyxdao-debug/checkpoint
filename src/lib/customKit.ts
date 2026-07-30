import { KITS } from "../data/kits";
import type { CustomKit, Step } from "../types";

export type CustomKitDef = {
  name: string;
  num: string;
  cat: string;
  agents: string[];
  brief: any[];
  steps: Step[];
  itemLabels: string[];
  planEyebrow: (S: any) => string;
  planTitle: string;
  planLede: string;
  meter: (approved: any[], S: any) => {
    left: string;
    right: string;
    foot: string;
    pct: number;
  };
  _custom: true;
  _source: CustomKit;
};

export function buildCustomKitDef(kit: CustomKit): CustomKitDef {
  const steps: Step[] = [];
  for (const ref of kit.steps) {
    const src = KITS[ref.kit];
    if (!src || !Array.isArray(src.steps)) continue;
    const s = src.steps[ref.idx];
    if (s) steps.push(s);
  }
  const agents: string[] = [];
  for (const s of steps) if (!agents.includes(s.agent)) agents.push(s.agent);
  const label = kit.name && kit.name.trim() ? kit.name.trim() : "Custom kit";
  return {
    name: label,
    num: "XI",
    cat: "CUSTOM",
    agents,
    brief: [],
    steps,
    itemLabels: steps.map((s) => s.label),
    planEyebrow: () => `THE PLAN / ${label.toUpperCase()} / COMPOSED BY YOU`,
    planTitle: "Your kit, <em>run.</em>",
    planLede:
      "Composed from your team's playbook, run through the same checkpoints. Pro feature, previewed free.",
    meter: (approved) => ({
      left: "CUSTOM KIT",
      right: `${approved.length} CALLS MADE · COMPOSED BY YOU`,
      foot: "PRO PREVIEW / FREE IN DEMO",
      pct: 100,
    }),
    _custom: true,
    _source: kit,
  };
}

export const CUSTOM_KEY = "__custom";

export function installCustomKitDef(def: CustomKitDef) {
  KITS[CUSTOM_KEY] = def;
}