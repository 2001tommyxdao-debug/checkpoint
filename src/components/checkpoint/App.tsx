import { useEffect } from "react";
import { GridBackground } from "./GridBackground";
import { Library } from "./Library";
import { Onboarding } from "./Onboarding";
import { ToastHost } from "./Toast";
import { Run } from "./Run";
import { Plan } from "./Plan";
import { Dash } from "./Dash";
import { Forge } from "./Forge";
import { TrainingDrawer } from "./TrainingDrawer";
import { useStore } from "../../state/store";
import { KITS } from "../../data/kits";
import { seedAnswers } from "../../lib/run";
import { CUSTOM_KEY, buildCustomKitDef, installCustomKitDef } from "../../lib/customKit";
import type { CustomKit } from "../../types";
import { PersistenceBridge } from "../../lib/persistence-bridge";
import { RUN_STEP, recordStep, setKitSlug } from "../../lib/runs";

export function CheckpointApp() {
  const screen = useStore((s) => s.screen);
  const patch = useStore((s) => s.patch);
  const hobbiesPromptSeen = useStore((s) => s.hobbiesPromptSeen);

  useEffect(() => {
    recordStep(RUN_STEP.APP_OPEN);
  }, []);

  // Every screen here is zustand state on a single route, so the router's
  // scroll restoration never fires. Without this, moving from a long plan to
  // the desk drops you halfway down the new page.
  useEffect(() => {
    if (typeof window === "undefined") return;
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [screen]);

  const startKit = (kitKey: string) => {
    const k = KITS[kitKey];
    if (!k || k.locked) return;
    setKitSlug(kitKey);
    recordStep(RUN_STEP.KIT_TAP, kitKey);
    const profile = useStore.getState().profile;
    patch({
      kit: kitKey,
      hired: k.agents ?? [],
      step: 0,
      approved: [],
      answers: seedAnswers(kitKey, profile),
      activeSteps: null,
      runActive: true,
      screen: "run",
    });
  };

  const startCustom = (kit: CustomKit) => {
    const def = buildCustomKitDef(kit);
    installCustomKitDef(def);
    setKitSlug("forge");
    recordStep(RUN_STEP.KIT_TAP, "forge");
    patch({
      screen: "run",
      kit: CUSTOM_KEY,
      customDef: def,
      hired: def.agents,
      step: 0,
      approved: [],
      answers: {},
      activeSteps: null,
      runActive: true,
    });
  };

  const finishOnboarding = () => {
    // Post-plan onboarding lands back on the plan; pill-triggered onboarding
    // lands on the library. If the user just finished their first plan and
    // the pill flag was set, we're in the post-plan branch: go back to the
    // plan they built. Otherwise, library.
    const s = useStore.getState();
    if (s.approved.length && s.kit) {
      patch({ screen: "plan" });
    } else {
      patch({ screen: "library" });
    }
  };

  // Suppress unused-var warning while keeping the flag observed here so the
  // Plan screen can rely on the freshest value from the same store instance.
  void hobbiesPromptSeen;

  return (
    <>
      <GridBackground />
      <PersistenceBridge />
      {screen === "library" && (
        <Library
          onStartKit={startKit}
          onOpenOnboarding={() => patch({ screen: "onboard" })}
          onOpenDash={() => patch({ screen: "dash" })}
          onOpenForge={() => patch({ screen: "forge" })}
          onStartCustom={startCustom}
        />
      )}
      {screen === "onboard" && <Onboarding onDone={finishOnboarding} />}
      {screen === "run" && <Run />}
      {screen === "plan" && <Plan />}
      {screen === "dash" && <Dash />}
      {screen === "forge" && <Forge />}
      <ToastHost />
      <TrainingDrawer />
    </>
  );
}