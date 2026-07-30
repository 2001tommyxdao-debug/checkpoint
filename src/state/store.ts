import { create } from "zustand";
import type {
  Approved,
  BillRead,
  CustomKit,
  PlanEvent,
  ResumeRead,
  SavedPlan,
  Screen,
  Step,
} from "../types";

const PROFILE_KEY = "checkpoint_profile";
const CUSTOM_KEY = "checkpoint_custom";
const PLANS_KEY = "checkpoint_plans";

type PersistedProfile = {
  profile: string[];
  userName: string | null;
  prefs: Record<string, [number, number]>;
  onboarded: boolean;
  hobbiesPromptSeen?: boolean;
  aboutMe?: string;
  tripAdaptations?: Record<string, "kept" | "ignored">;
  tripKitchenNudge?: Record<string, "planned" | "skipped">;
};

function safeRecord<T extends string>(v: unknown): Record<string, T> {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, T>) : {};
}

type PersistedCustom = {
  customKits: CustomKit[];
};

function safeParse<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function loadProfile(): PersistedProfile {
  const fallback: PersistedProfile = {
    profile: [],
    userName: null,
    prefs: {},
    onboarded: false,
    hobbiesPromptSeen: false,
    aboutMe: "",
    tripAdaptations: {},
    tripKitchenNudge: {},
  };
  if (typeof window === "undefined") return fallback;
  try {
    const parsed = safeParse<PersistedProfile>(localStorage.getItem(PROFILE_KEY));
    if (!parsed) return fallback;
    return {
      profile: Array.isArray(parsed.profile) ? parsed.profile.slice(0, 3) : [],
      userName: typeof parsed.userName === "string" ? parsed.userName : null,
      prefs: parsed.prefs && typeof parsed.prefs === "object" ? parsed.prefs : {},
      onboarded: !!parsed.onboarded,
      hobbiesPromptSeen: !!parsed.hobbiesPromptSeen,
      aboutMe: typeof parsed.aboutMe === "string" ? parsed.aboutMe : "",
      tripAdaptations: safeRecord<"kept" | "ignored">(parsed.tripAdaptations),
      tripKitchenNudge: safeRecord<"planned" | "skipped">(parsed.tripKitchenNudge),
    };
  } catch {
    return fallback;
  }
}

function loadCustom(): CustomKit[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = safeParse<PersistedCustom>(localStorage.getItem(CUSTOM_KEY));
    if (!parsed || !Array.isArray(parsed.customKits)) return [];
    return parsed.customKits;
  } catch {
    return [];
  }
}

function loadLocalPlans(): SavedPlan[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = safeParse<{ plans: SavedPlan[] }>(localStorage.getItem(PLANS_KEY));
    if (!parsed || !Array.isArray(parsed.plans)) return [];
    return parsed.plans;
  } catch {
    return [];
  }
}

let profileTimer: ReturnType<typeof setTimeout> | null = null;
let customTimer: ReturnType<typeof setTimeout> | null = null;
let plansTimer: ReturnType<typeof setTimeout> | null = null;

function persistProfile(state: CheckpointState) {
  if (typeof window === "undefined") return;
  if (profileTimer) clearTimeout(profileTimer);
  profileTimer = setTimeout(() => {
    try {
      const payload: PersistedProfile = {
        profile: state.profile,
        userName: state.userName,
        prefs: state.prefs,
        onboarded: state.onboarded,
        hobbiesPromptSeen: state.hobbiesPromptSeen,
        aboutMe: state.aboutMe,
        tripAdaptations: state.tripAdaptations,
        tripKitchenNudge: state.tripKitchenNudge,
      };
      localStorage.setItem(PROFILE_KEY, JSON.stringify(payload));
    } catch {
      /* degrade silently */
    }
  }, 250);
}

function persistCustom(state: CheckpointState) {
  if (typeof window === "undefined") return;
  if (customTimer) clearTimeout(customTimer);
  customTimer = setTimeout(() => {
    try {
      const payload: PersistedCustom = { customKits: state.customKits };
      localStorage.setItem(CUSTOM_KEY, JSON.stringify(payload));
    } catch {
      /* degrade silently */
    }
  }, 250);
}

function persistPlans(state: CheckpointState) {
  if (typeof window === "undefined") return;
  if (plansTimer) clearTimeout(plansTimer);
  plansTimer = setTimeout(() => {
    try {
      localStorage.setItem(PLANS_KEY, JSON.stringify({ plans: state.saved }));
    } catch {
      /* degrade silently */
    }
  }, 250);
}

export type CheckpointState = {
  // persisted
  profile: string[];
  onboarded: boolean;
  userName: string | null;
  prefs: Record<string, [number, number]>;
  customKits: CustomKit[];
  hobbiesPromptSeen: boolean;
  /** One optional line the user wrote about themselves: dietary rules, an
   *  injury, a constraint. Passed to the agents as context and never scored,
   *  matched on, or shown back as a label. */
  aboutMe: string;
  /**
   * What the user decided about a trip that rewrote their other plans, keyed
   * by the trip's plan id. `kept` means they accepted the rewrite, `ignored`
   * means leave my original times alone. Absent means they have not been
   * asked yet, which is what makes the prompt appear exactly once.
   *
   * Local only, like `hobbiesPromptSeen`: a preference about one device's
   * calendar view does not need a column.
   */
  tripAdaptations: Record<string, "kept" | "ignored">;
  /** Trips whose welcome-back Kitchen nudge has been answered or waved off. */
  tripKitchenNudge: Record<string, "planned" | "skipped">;

  // session
  kit: string | null;
  customDef: any | null;
  customIdx: number | null;
  hired: string[];
  step: number;
  approved: Approved[];
  answers: Record<string, any>;
  activeSteps: Step[] | null;
  saved: SavedPlan[];
  runActive: boolean;
  resume: ResumeRead | null;
  bill: BillRead | null;
  screen: Screen;
  trainingAgent: string | null;
  /** Set when the plan sends the user back to change their answers, so Run
   *  opens on the brief instead of the hire screen. Run clears it on read. */
  reopenBrief: boolean;
  /** The saved plan the current run is editing. Changing your mind updates
   *  that plan instead of leaving the old one behind with its own events. */
  replacingPlanId: string | null;

  // setters
  set: <K extends keyof CheckpointState>(key: K, value: CheckpointState[K]) => void;
  patch: (partial: Partial<CheckpointState>) => void;

  setProfile: (ids: string[]) => void;
  setUserName: (name: string | null) => void;
  setOnboarded: (v: boolean) => void;
  setPref: (agent: string, value: [number, number]) => void;
  setHobbiesPromptSeen: (v: boolean) => void;
  setAboutMe: (v: string) => void;
  setTripAdaptation: (tripId: string, choice: "kept" | "ignored") => void;
  setTripKitchenNudge: (tripId: string, choice: "planned" | "skipped") => void;

  addCustomKit: (kit: CustomKit) => void;
  removeCustomKit: (name: string) => void;

  setAnswer: (id: string, value: any) => void;
  approve: (a: Approved) => void;
  resetRun: () => void;
  savePlan: (plan: SavedPlan) => void;
  replacePlan: (id: string, plan: SavedPlan) => void;
  removeSaved: (id: string) => void;
  updatePlanEvents: (planId: string, events: PlanEvent[]) => void;
};

const initialPersisted = loadProfile();
const initialCustom = loadCustom();
const initialPlans = loadLocalPlans();

export const useStore = create<CheckpointState>((set, get) => ({
  profile: initialPersisted.profile,
  onboarded: initialPersisted.onboarded,
  userName: initialPersisted.userName,
  prefs: initialPersisted.prefs,
  customKits: initialCustom,
  hobbiesPromptSeen: !!initialPersisted.hobbiesPromptSeen,
  aboutMe: initialPersisted.aboutMe ?? "",
  tripAdaptations: initialPersisted.tripAdaptations ?? {},
  tripKitchenNudge: initialPersisted.tripKitchenNudge ?? {},

  kit: null,
  customDef: null,
  customIdx: null,
  hired: [],
  step: 0,
  approved: [],
  answers: {},
  activeSteps: null,
  saved: initialPlans,
  runActive: false,
  resume: null,
  bill: null,
  screen: "library",
  trainingAgent: null,
  reopenBrief: false,
  replacingPlanId: null,

  set: (key, value) => {
    set({ [key]: value } as Partial<CheckpointState>);
    const s = get();
    if (
      key === "profile" ||
      key === "userName" ||
      key === "prefs" ||
      key === "onboarded" ||
      key === "hobbiesPromptSeen" ||
      key === "aboutMe" ||
      key === "tripAdaptations" ||
      key === "tripKitchenNudge"
    ) {
      persistProfile(s);
    }
    if (key === "customKits") persistCustom(s);
    if (key === "saved") persistPlans(s);
  },
  patch: (partial) => {
    set(partial);
    const s = get();
    if (
      "profile" in partial ||
      "userName" in partial ||
      "prefs" in partial ||
      "onboarded" in partial ||
      "hobbiesPromptSeen" in partial ||
      "aboutMe" in partial
    ) {
      persistProfile(s);
    }
    if ("customKits" in partial) persistCustom(s);
    if ("saved" in partial) persistPlans(s);
  },

  setProfile: (ids) => {
    const next = ids.slice(0, 3);
    set({ profile: next });
    persistProfile(get());
  },
  setUserName: (name) => {
    set({ userName: name });
    persistProfile(get());
  },
  setOnboarded: (v) => {
    set({ onboarded: v });
    persistProfile(get());
  },
  setHobbiesPromptSeen: (v) => {
    set({ hobbiesPromptSeen: v });
    persistProfile(get());
  },
  setAboutMe: (v) => {
    set({ aboutMe: v.slice(0, 280) });
    persistProfile(get());
  },
  setTripAdaptation: (tripId, choice) => {
    set((state) => ({ tripAdaptations: { ...state.tripAdaptations, [tripId]: choice } }));
    persistProfile(get());
  },
  setTripKitchenNudge: (tripId, choice) => {
    set((state) => ({ tripKitchenNudge: { ...state.tripKitchenNudge, [tripId]: choice } }));
    persistProfile(get());
  },
  setPref: (agent, value) => {
    set((state) => ({ prefs: { ...state.prefs, [agent]: value } }));
    persistProfile(get());
  },

  addCustomKit: (kit) => {
    set((state) => ({ customKits: [...state.customKits, kit] }));
    persistCustom(get());
  },
  removeCustomKit: (name) => {
    set((state) => ({ customKits: state.customKits.filter((k) => k.name !== name) }));
    persistCustom(get());
  },

  setAnswer: (id, value) =>
    set((state) => ({ answers: { ...state.answers, [id]: value } })),
  approve: (a) => set((state) => ({ approved: [...state.approved, a] })),
  resetRun: () =>
    set({
      kit: null,
      customDef: null,
      customIdx: null,
      step: 0,
      approved: [],
      answers: {},
      activeSteps: null,
      runActive: false,
      resume: null,
      bill: null,
      reopenBrief: false,
      replacingPlanId: null,
    }),
  savePlan: (plan) => {
    set((state) => ({ saved: [...state.saved, plan] }));
    persistPlans(get());
  },
  /**
   * Swap a plan in place, keeping its position in the list. `plan` carries a
   * fresh id, so the persistence bridge sees the old id leave and the new one
   * arrive and syncs the whole row rather than only the event array. Falls
   * back to an append when the original is gone, so a re-run never loses work.
   */
  replacePlan: (id, plan) => {
    set((state) => {
      const idx = state.saved.findIndex((p) => p.id === id);
      if (idx === -1) return { saved: [...state.saved, plan] };
      const next = [...state.saved];
      next[idx] = plan;
      return { saved: next };
    });
    persistPlans(get());
  },
  removeSaved: (id) => {
    set((state) => ({ saved: state.saved.filter((p) => p.id !== id) }));
    persistPlans(get());
  },
  updatePlanEvents: (planId, events) => {
    set((state) => ({
      saved: state.saved.map((p) => (p.id === planId ? { ...p, events } : p)),
    }));
    persistPlans(get());
  },
}));
