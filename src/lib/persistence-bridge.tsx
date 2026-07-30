import { useEffect, useRef } from "react";
import { useAuth } from "./auth/useAuth";
import { useStore } from "../state/store";
import { showToast } from "../components/checkpoint/Toast";
import {
  addCustomKit,
  addPlan,
  hasMigrated,
  loadCustomKits,
  loadPlans,
  loadProfile,
  migrateLocalToAccount,
  readLocalCustomKits,
  readLocalPlans,
  readLocalProfile,
  removeCustomKit,
  removePlan,
  savePartialProfile,
  updatePlanEvents,
} from "./persistence";

export function PersistenceBridge() {
  const { user, status } = useAuth();
  const uid = user?.id ?? null;
  const migrationDone = useRef<string | null>(null);
  const hydrating = useRef(false);

  // Hydrate on sign-in.
  useEffect(() => {
    if (status !== "signed-in" || !uid) return;
    let cancelled = false;
    (async () => {
      hydrating.current = true;
      try {
        if (!hasMigrated(uid) && migrationDone.current !== uid) {
          migrationDone.current = uid;
          const sessionPlans = useStore.getState().saved;
          const r = await migrateLocalToAccount(uid, sessionPlans);
          if (r.movedPlans + r.movedKits > 0 || r.movedProfile) {
            const bits: string[] = [];
            if (r.movedPlans > 0) {
              bits.push(`your ${r.movedPlans} plan${r.movedPlans === 1 ? "" : "s"}`);
            }
            if (r.movedProfile) bits.push("your profile");
            if (r.movedKits > 0) {
              bits.push(`${r.movedKits} custom kit${r.movedKits === 1 ? "" : "s"}`);
            }
            showToast(`Brought ${bits.join(" and ")} across.`);
          }
          if (r.failed > 0) {
            showToast("Some plans could not sync yet. They are still on this device.");
          }
        }
        const [profile, kits, plans] = await Promise.all([
          loadProfile(),
          loadCustomKits(),
          loadPlans(),
        ]);
        if (cancelled) return;
        // Derive hobbiesPromptSeen without a new column: once a signed-in
        // profile is either onboarded or already has hobbies picked, treat
        // the hobbies prompt as seen so a reload or second device does not
        // ask again.
        const derivedSeen =
          !!profile.onboarded || (profile.hobbies?.length ?? 0) > 0;
        useStore.setState({
          profile: profile.hobbies,
          userName: profile.displayName,
          onboarded: profile.onboarded,
          prefs: profile.agentPrefs,
          customKits: kits,
          saved: plans,
          hobbiesPromptSeen: derivedSeen,
          aboutMe: profile.aboutMe,
        });
      } finally {
        setTimeout(() => {
          hydrating.current = false;
        }, 0);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [status, uid]);

  // On sign-out: restore local (empty after migration) and clear session plans.
  useEffect(() => {
    if (status !== "signed-out") return;
    migrationDone.current = null;
    const local = readLocalProfile();
    const kits = readLocalCustomKits();
    const plans = readLocalPlans();
    hydrating.current = true;
    useStore.setState({
      profile: local.hobbies,
      userName: local.displayName,
      onboarded: local.onboarded,
      prefs: local.agentPrefs,
      customKits: kits,
      saved: plans,
      aboutMe: local.aboutMe,
    });
    setTimeout(() => {
      hydrating.current = false;
    }, 0);
  }, [status]);

  // While signed-in: mirror store changes.
  useEffect(() => {
    if (status !== "signed-in" || !uid) return;

    let prev = useStore.getState();
    let profileTimer: ReturnType<typeof setTimeout> | null = null;
    let pendingPatch: Parameters<typeof savePartialProfile>[0] = {};

    const flushProfile = () => {
      const patch = pendingPatch;
      pendingPatch = {};
      if (Object.keys(patch).length === 0) return;
      savePartialProfile(patch).then((r) => {
        if (r.ok) return;
        savePartialProfile(patch).then((r2) => {
          if (!r2.ok) showToast("Could not sync that. It is saved on this device.");
        });
      });
    };

    const unsub = useStore.subscribe((state) => {
      if (hydrating.current) {
        prev = state;
        return;
      }

      if (state.profile !== prev.profile) pendingPatch.hobbies = state.profile;
      if (state.userName !== prev.userName) pendingPatch.displayName = state.userName;
      if (state.onboarded !== prev.onboarded) pendingPatch.onboarded = state.onboarded;
      if (state.prefs !== prev.prefs) pendingPatch.agentPrefs = state.prefs;
      if (state.aboutMe !== prev.aboutMe) pendingPatch.aboutMe = state.aboutMe;
      if (Object.keys(pendingPatch).length > 0) {
        if (profileTimer) clearTimeout(profileTimer);
        profileTimer = setTimeout(flushProfile, 250);
      }

      if (state.customKits !== prev.customKits) {
        const prevByName = new Map(prev.customKits.map((k) => [k.name, k]));
        const nextByName = new Map(state.customKits.map((k) => [k.name, k]));
        for (const [name, kit] of nextByName) {
          if (prevByName.has(name)) continue;
          addCustomKit(kit).then((r) => {
            if (r.ok && r.kit.id && r.kit.id !== kit.id) {
              const cur = useStore.getState().customKits;
              const nextList = cur.map((x) => (x.name === name ? { ...x, id: r.kit.id } : x));
              hydrating.current = true;
              useStore.setState({ customKits: nextList });
              setTimeout(() => {
                hydrating.current = false;
              }, 0);
            } else if (!r.ok) {
              addCustomKit(kit).then((r2) => {
                if (!r2.ok) showToast("Could not sync that. It is saved on this device.");
              });
            }
          });
        }
        for (const [name, kit] of prevByName) {
          if (nextByName.has(name)) continue;
          removeCustomKit(kit);
        }
      }

      if (state.saved !== prev.saved) {
        const prevIds = new Set(prev.saved.map((p) => p.id));
        const nextIds = new Set(state.saved.map((p) => p.id));
        const prevById = new Map(prev.saved.map((p) => [p.id, p]));
        for (const plan of state.saved) {
          if (prevIds.has(plan.id)) continue;
          addPlan(plan).then((r) => {
            if (r.ok && r.plan.id !== plan.id) {
              const cur = useStore.getState().saved;
              const nextList = cur.map((x) =>
                x.id === plan.id ? { ...x, id: r.plan.id, savedAt: r.plan.savedAt } : x,
              );
              hydrating.current = true;
              useStore.setState({ saved: nextList });
              setTimeout(() => {
                hydrating.current = false;
              }, 0);
            } else if (!r.ok) {
              addPlan(plan).then((r2) => {
                if (!r2.ok) showToast("Could not sync that. It is saved on this device.");
              });
            }
          });
        }
        for (const plan of prev.saved) {
          if (nextIds.has(plan.id)) continue;
          removePlan(plan.id);
        }
        // Event edits on existing plans.
        for (const plan of state.saved) {
          const before = prevById.get(plan.id);
          if (!before) continue;
          if (before.events !== plan.events) {
            updatePlanEvents(plan.id, plan.events ?? []);
          }
        }
      }

      prev = state;
    });

    return () => {
      unsub();
      if (profileTimer) {
        clearTimeout(profileTimer);
        flushProfile();
      }
    };
  }, [status, uid]);

  return null;
}