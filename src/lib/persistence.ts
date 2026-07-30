import { getSupabaseBrowser } from "./auth/supabase-browser";
import type { CustomKit, PlanEvent, SavedPlan } from "../types";

/**
 * One adapter, two backends.
 *
 * Signed out: reads and writes localStorage. Keys stay `checkpoint_profile`
 *   and `checkpoint_custom`. Saved plans are session-only (in memory only,
 *   not persisted here).
 * Signed in: reads and writes Supabase, through the browser client, against
 *   the `profiles`, `custom_kits`, and `plans` tables.
 *
 * The store must not know which backend it is talking to. Component code
 * never touches storage directly; it goes through these functions or lets
 * the PersistenceBridge sync store changes.
 */

const PROFILE_KEY = "checkpoint_profile";
const CUSTOM_KEY = "checkpoint_custom";
const PLANS_KEY = "checkpoint_plans";
const MIGRATED_KEY = "checkpoint_migrated_"; // + userId

export type ProfilePatch = Partial<{
  displayName: string | null;
  hobbies: string[];
  onboarded: boolean;
  agentPrefs: Record<string, [number, number]>;
  aboutMe: string;
}>;

export type ProfileSnapshot = {
  displayName: string | null;
  hobbies: string[];
  onboarded: boolean;
  agentPrefs: Record<string, [number, number]>;
  aboutMe: string;
};

const EMPTY_PROFILE: ProfileSnapshot = {
  displayName: null,
  hobbies: [],
  onboarded: false,
  agentPrefs: {},
  aboutMe: "",
};

async function currentUserId(): Promise<string | null> {
  if (typeof window === "undefined") return null;
  try {
    const { data } = await getSupabaseBrowser().auth.getUser();
    return data.user?.id ?? null;
  } catch {
    return null;
  }
}

/* -------------------- local backend -------------------- */

export function readLocalProfile(): ProfileSnapshot {
  if (typeof window === "undefined") return EMPTY_PROFILE;
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return EMPTY_PROFILE;
    const p = JSON.parse(raw);
    return {
      displayName: typeof p.userName === "string" ? p.userName : null,
      hobbies: Array.isArray(p.profile) ? p.profile.slice(0, 3) : [],
      onboarded: !!p.onboarded,
      agentPrefs: p.prefs && typeof p.prefs === "object" ? p.prefs : {},
      aboutMe: typeof p.aboutMe === "string" ? p.aboutMe : "",
    };
  } catch {
    return EMPTY_PROFILE;
  }
}

function writeLocalProfile(patch: ProfilePatch) {
  if (typeof window === "undefined") return;
  try {
    const cur = readLocalProfile();
    const next = {
      userName: patch.displayName !== undefined ? patch.displayName : cur.displayName,
      profile: patch.hobbies ?? cur.hobbies,
      onboarded: patch.onboarded ?? cur.onboarded,
      prefs: patch.agentPrefs ?? cur.agentPrefs,
      aboutMe: patch.aboutMe ?? cur.aboutMe,
    };
    localStorage.setItem(PROFILE_KEY, JSON.stringify(next));
  } catch {
    /* degrade silently */
  }
}

export function readLocalCustomKits(): CustomKit[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(CUSTOM_KEY);
    if (!raw) return [];
    const p = JSON.parse(raw);
    return Array.isArray(p.customKits) ? p.customKits : [];
  } catch {
    return [];
  }
}

export function readLocalPlans(): SavedPlan[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(PLANS_KEY);
    if (!raw) return [];
    const p = JSON.parse(raw);
    return Array.isArray(p.plans) ? (p.plans as SavedPlan[]) : [];
  } catch {
    return [];
  }
}

function writeLocalCustomKits(kits: CustomKit[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(CUSTOM_KEY, JSON.stringify({ customKits: kits }));
  } catch {
    /* degrade silently */
  }
}

function clearLocal() {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(PROFILE_KEY);
    localStorage.removeItem(CUSTOM_KEY);
    localStorage.removeItem(PLANS_KEY);
  } catch {
    /* degrade silently */
  }
}

/* -------------------- public interface -------------------- */

export async function loadProfile(): Promise<ProfileSnapshot> {
  const uid = await currentUserId();
  if (!uid) return readLocalProfile();
  const { data, error } = await getSupabaseBrowser()
    .from("profiles")
    .select("display_name, hobbies, onboarded, agent_prefs, about_me")
    .eq("id", uid)
    .maybeSingle();
  // A transient fetch error must not wipe the in-UI profile. Every
  // savePartialProfile mirrors to localStorage, so degrade to that mirror.
  if (error || !data) return readLocalProfile();
  return {
    displayName: data.display_name ?? null,
    hobbies: Array.isArray(data.hobbies) ? (data.hobbies as string[]) : [],
    onboarded: !!data.onboarded,
    agentPrefs: (data.agent_prefs as Record<string, [number, number]>) ?? {},
    aboutMe: typeof data.about_me === "string" ? data.about_me : "",
  };
}

export async function savePartialProfile(patch: ProfilePatch): Promise<{ ok: boolean }> {
  const uid = await currentUserId();
  if (!uid) {
    writeLocalProfile(patch);
    return { ok: true };
  }
  const row: {
    id: string;
    display_name?: string | null;
    hobbies?: string[];
    onboarded?: boolean;
    agent_prefs?: Record<string, [number, number]>;
    about_me?: string;
  } = { id: uid };
  if (patch.displayName !== undefined) row.display_name = patch.displayName;
  if (patch.hobbies !== undefined) row.hobbies = patch.hobbies;
  if (patch.onboarded !== undefined) row.onboarded = patch.onboarded;
  if (patch.agentPrefs !== undefined) row.agent_prefs = patch.agentPrefs;
  if (patch.aboutMe !== undefined) row.about_me = patch.aboutMe;
  const { error } = await getSupabaseBrowser().from("profiles").upsert(row, { onConflict: "id" });
  // Mirror to local so an offline session survives.
  writeLocalProfile(patch);
  return { ok: !error };
}

export async function loadCustomKits(): Promise<CustomKit[]> {
  const uid = await currentUserId();
  if (!uid) return readLocalCustomKits();
  const { data, error } = await getSupabaseBrowser()
    .from("custom_kits")
    .select("id, name, steps")
    .order("created_at", { ascending: true });
  if (error || !data) return [];
  return data.map((r) => ({ id: r.id as string, name: r.name as string, steps: r.steps as CustomKit["steps"] }));
}

export async function addCustomKit(kit: CustomKit): Promise<{ ok: boolean; kit: CustomKit }> {
  const uid = await currentUserId();
  if (!uid) {
    const kits = readLocalCustomKits();
    if (!kits.some((k) => k.name === kit.name)) writeLocalCustomKits([...kits, kit]);
    return { ok: true, kit };
  }
  const { data, error } = await getSupabaseBrowser()
    .from("custom_kits")
    .insert({ user_id: uid, name: kit.name, steps: kit.steps })
    .select("id")
    .single();
  if (error || !data) return { ok: false, kit };
  return { ok: true, kit: { ...kit, id: data.id as string } };
}

export async function removeCustomKit(kit: CustomKit): Promise<{ ok: boolean }> {
  const uid = await currentUserId();
  if (!uid) {
    writeLocalCustomKits(readLocalCustomKits().filter((k) => k.name !== kit.name));
    return { ok: true };
  }
  const client = getSupabaseBrowser();
  const del = kit.id
    ? client.from("custom_kits").delete().eq("id", kit.id)
    : client.from("custom_kits").delete().eq("name", kit.name);
  const { error } = await del;
  return { ok: !error };
}

export async function loadPlans(): Promise<SavedPlan[]> {
  const uid = await currentUserId();
  if (!uid) return [];
  const { data, error } = await getSupabaseBrowser()
    .from("plans")
    .select("*")
    .order("created_at", { ascending: false });
  if (error || !data) return [];
  return data.map(
    (r): SavedPlan => ({
      id: r.id as string,
      kitKey: r.kit_key as string,
      kitName: r.kit_name as string,
      savedAt: new Date(r.created_at as string).getTime(),
      title: r.title as string,
      meterRight: (r.meter_right as string) ?? "",
      answers: (r.answers as Record<string, unknown>) ?? {},
      approved: (r.approved as SavedPlan["approved"]) ?? [],
      activeSteps: (r.steps as SavedPlan["activeSteps"]) ?? null,
      customDef: (r.custom_def as unknown) ?? undefined,
      dest: (r.dest as string) ?? undefined,
      events: (((r as any).events as PlanEvent[]) ?? []),
    }),
  );
}

export async function addPlan(plan: SavedPlan): Promise<{ ok: boolean; plan: SavedPlan }> {
  const uid = await currentUserId();
  if (!uid) return { ok: true, plan };
  const { data, error } = await getSupabaseBrowser()
    .from("plans")
    .insert({
      user_id: uid,
      kit_key: plan.kitKey,
      kit_name: plan.kitName,
      title: plan.title,
      meter_right: plan.meterRight,
      approved: plan.approved,
      answers: plan.answers,
      steps: plan.activeSteps,
      custom_def: plan.customDef ?? null,
      dest: plan.dest ?? null,
      events: plan.events ?? [],
    } as any)
    .select("id, created_at")
    .single();
  if (error || !data) return { ok: false, plan };
  return {
    ok: true,
    plan: {
      ...plan,
      id: data.id as string,
      savedAt: new Date(data.created_at as string).getTime(),
    },
  };
}

export async function removePlan(id: string): Promise<{ ok: boolean }> {
  const uid = await currentUserId();
  if (!uid) return { ok: true }; // in-memory removal handled by the store
  const { error } = await getSupabaseBrowser().from("plans").delete().eq("id", id);
  return { ok: !error };
}

export async function updatePlanEvents(
  planId: string,
  events: PlanEvent[],
): Promise<{ ok: boolean }> {
  const uid = await currentUserId();
  if (!uid) return { ok: true }; // local mirror handled by the store's debounced write
  const { error } = await getSupabaseBrowser()
    .from("plans")
    .update({ events } as any)
    .eq("id", planId);
  return { ok: !error };
}

/* -------------------- migration on sign-in -------------------- */

export function hasMigrated(uid: string): boolean {
  if (typeof window === "undefined") return true;
  try {
    return !!localStorage.getItem(MIGRATED_KEY + uid);
  } catch {
    return true;
  }
}

export function markMigrated(uid: string) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(MIGRATED_KEY + uid, "1");
  } catch {
    /* degrade silently */
  }
}

export type MigrationResult = {
  movedProfile: boolean;
  movedKits: number;
  movedPlans: number;
  failed: number;
};

export async function migrateLocalToAccount(
  uid: string,
  sessionPlans: SavedPlan[],
): Promise<MigrationResult> {
  const result: MigrationResult = { movedProfile: false, movedKits: 0, movedPlans: 0, failed: 0 };
  const supabase = getSupabaseBrowser();

  const local = readLocalProfile();
  const localKits = readLocalCustomKits();

  // Profile: local values win for anything the account has not set.
  const { data: remoteProfile } = await supabase
    .from("profiles")
    .select("display_name, hobbies, onboarded, agent_prefs, about_me")
    .eq("id", uid)
    .maybeSingle();

  const patch: {
    id: string;
    display_name?: string | null;
    hobbies?: string[];
    onboarded?: boolean;
    agent_prefs?: Record<string, [number, number]>;
    about_me?: string;
  } = { id: uid };
  const remoteName = remoteProfile?.display_name ?? null;
  const remoteHobbies = Array.isArray(remoteProfile?.hobbies)
    ? (remoteProfile!.hobbies as string[])
    : [];
  const remoteOnboarded = !!remoteProfile?.onboarded;
  const remotePrefs = ((remoteProfile?.agent_prefs as Record<string, [number, number]>) ?? {});

  if (!remoteName && local.displayName) {
    patch.display_name = local.displayName;
    result.movedProfile = true;
  }
  if (remoteHobbies.length === 0 && local.hobbies.length > 0) {
    patch.hobbies = local.hobbies;
    result.movedProfile = true;
  }
  if (!remoteOnboarded && local.onboarded) {
    patch.onboarded = true;
    result.movedProfile = true;
  }
  const remoteAboutMe =
    typeof remoteProfile?.about_me === "string" ? remoteProfile.about_me : "";
  if (!remoteAboutMe && local.aboutMe) {
    patch.about_me = local.aboutMe;
    result.movedProfile = true;
  }
  // Agent prefs: merge, account wins on conflict.
  const mergedPrefs = { ...local.agentPrefs, ...remotePrefs };
  if (
    Object.keys(local.agentPrefs).length > 0 &&
    JSON.stringify(mergedPrefs) !== JSON.stringify(remotePrefs)
  ) {
    patch.agent_prefs = mergedPrefs;
    result.movedProfile = true;
  }
  if (Object.keys(patch).length > 1) {
    const { error: profileErr } = await supabase
      .from("profiles")
      .upsert(patch, { onConflict: "id" });
    if (profileErr) result.failed += 1;
  }

  // Custom kits: insert any local kit whose (name + step signature) is not
  // already present on the account.
  if (localKits.length > 0) {
    const { data: remoteKits } = await supabase.from("custom_kits").select("name, steps");
    const sig = (k: { name: string; steps: unknown }) => `${k.name}::${JSON.stringify(k.steps)}`;
    const seen = new Set((remoteKits ?? []).map(sig));
    const toInsert = localKits
      .filter((k) => !seen.has(sig(k)))
      .map((k) => ({ user_id: uid, name: k.name, steps: k.steps }));
    if (toInsert.length > 0) {
      const { error } = await supabase.from("custom_kits").insert(toInsert);
      if (!error) result.movedKits = toInsert.length;
      else result.failed += 1;
    }
  }

  // Plans: insert every in-session plan. These are what the demo produced
  // and losing them here would defeat the whole point of the migration.
  for (const plan of sessionPlans) {
    const r = await addPlan(plan);
    if (r.ok) result.movedPlans += 1;
    else result.failed += 1;
  }

  // Only clear the local mirror and mark the migration done when every write
  // above succeeded. On partial failure keep the local keys so the next
  // sign-in retries automatically.
  if (result.failed === 0) {
    markMigrated(uid);
    clearLocal();
  }
  return result;
}