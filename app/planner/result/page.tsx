"use client";

import { Leaf } from "lucide-react";
import { Button, Card, Tabs } from "@soilmate/ui";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import CropRotation from "../../components/CropRotation";
import GardenChat from "../../components/GardenChat";
import AlbumDashboard from "../../components/looks/Album";
import { saveAlbum, savedCopy } from "../../components/albums/store";
import NavAlbumsLink from "../../components/albums/NavAlbumsLink";
import SiteFooter from "../../components/site/SiteFooter";
import SiteTopBar from "../../components/site/SiteTopBar";
import { recordProgress, showNotice } from "../../components/progress/store";
import PixelSprite from "../../components/PixelSprite";
import { Rosie } from "../../components/Rosie";
import { useFreshClimate } from "./useFreshClimate";
import "../../components/card-frame.art.css";
import "../../components/notes.css";
import "./result-states.css";
import {
  downloadPlantingCalendar,
  NeighborCheck,
  ShoppingList,
} from "../../components/PlanExtras";
import {
  createExampleGardenPlan,
  createFallbackGardenPlan,
  refreshGuideTiming,
  shufflePlan,
  slugify,
  swapPlant,
  swapZones,
} from "../../../lib/garden-plan";
import { currentClimate } from "../../../lib/climate";
import { loadGardenProgress, newerResult, startProgress, toggleQuest, toggleStamp } from "../../../lib/garden-progress";
import { LOADING_STAGES, providerLabel, readPlanStream } from "../../../lib/plan/read-plan-stream";
import { addStep, stepBack, undoableStep, type GardenStep, type StepKind } from "../../../lib/undo";
import { AI_OFF_WARNING } from "../../../lib/plan/warnings";
import { applyAmounts, defaultAmounts } from "../../../lib/plan/amounts";
import {
  getAreaCopy,
  getGardenMethodLabel,
} from "../../../lib/planner-config";
import {
  PLANNER_RESULT_KEY,
  readLocalJson,
  readSessionJson,
  writeSessionJson,
} from "../../../lib/session-storage";
import type {
  AmountsMode,
  ChatMessage,
  ClimateContext,
  GardenPlan,
  GrowingUnitInput,
  InGroundInput,
  Layout,
  PlannerInput,
  PlanResponseBody,
  PlanTips,
  StoredPlannerResult,
  TipItem,
} from "../../../lib/types";

/** A progress event from the plan stream ("climate", "generating", "result", ...). */
interface PlanProgressEvent {
  type: string;
  provider?: string;
}

type GenerateResponse = Partial<PlanResponseBody> & { error?: string };

type PlanTransform = (plan: GardenPlan, options: { climate: ClimateContext | null }) => GardenPlan;

const UNDONE: Record<StepKind, string> = { shuffle: "Shuffle undone", swap: "Swap undone", change: "Change undone" };

type TipGroupKey = "preferenceHelp" | "companionPlanting" | "avoid" | "watering" | "commonMistakes";

/** Results are written only by the planner pages, so any stored object is taken as one. */
function isStoredResult(value: unknown): value is StoredPlannerResult {
  return typeof value === "object" && value !== null;
}

function readStoredResult(): StoredPlannerResult | null {
  const value: unknown = readSessionJson(PLANNER_RESULT_KEY);
  return isStoredResult(value) ? loadGardenProgress(newerResult(value, savedCopy(value)), readLocalJson) : null;
}

function inputSummary(input: PlannerInput | undefined) {
  if (!input) {
    return "Example garden";
  }
  if (input.gardenType === "in_ground") {
    // In-ground inputs always carry inGround details (see the planner submit handler).
    const inGround = input.inGround as InGroundInput;
    const sections = inGround.sectionCount === 1
      ? "one plot"
      : `${inGround.sectionCount} sections`;
    return `${input.zipCode} · In-ground · ${inGround.width} × ${inGround.length} ft · ${sections}`;
  }
  const areaCopy = getAreaCopy(input.gardenType);
  const sizes = input.units.map((unit: GrowingUnitInput) => `${unit.width}×${unit.length}`).join(", ");
  const quantityLabel = input.units.length === 1 ? areaCopy.singular : areaCopy.plural;
  return `${input.zipCode} · ${input.units.length} ${quantityLabel} · ${sizes} ft`;
}

const LOADING_SPRITES = ["basil", "tomato", "sunflower"];

function GardenLoadingPage({
  input,
  progress,
}: {
  input: PlannerInput | undefined;
  progress: PlanProgressEvent | null;
}) {
  const stageIndex = Math.max(0, LOADING_STAGES.indexOf(progress?.type ?? ""));
  const stages = [
    "Checking your local climate",
    progress?.type === "generating" ? providerLabel(progress.provider) : "Choosing plants",
    "Preparing your guide",
  ];
  const editHref = input
    ? `/planner?edit=1&type=${encodeURIComponent(input.gardenType)}#planner`
    : "/planner?edit=1#planner";
  return (
    <div>
      <SiteTopBar
        badge={false}
        action={input ? <Button variant="secondary" asChild><a href={editHref}>Edit Inputs</a></Button> : null}
      />
      <main className="loading-main">
        <Card variant="sheet" className="loading-card">
          <p className="loading-kicker px" aria-hidden="true">Page 1 · being assembled</p>
          <Rosie mood="thinking" size={64} className="loading-rosie" />
          <h1 className="loading-title">Collecting your garden…</h1>
          <p className="loading-lead">
            We are matching plants to your dimensions, sunlight, location, and preferences.
          </p>
          {input ? <div className="loading-slip">{inputSummary(input)}</div> : null}
          <ol className="loading-steps" aria-label="Plan generation in progress">
            {stages.map((label, index) => {
              const state = index < stageIndex ? "done" : index === stageIndex ? "active" : "waiting";
              return (
                <li
                  key={index}
                  className={`loading-step is-${state}${state === "waiting" ? "" : " card-frame"}`}
                  aria-current={state === "active" ? "step" : undefined}
                >
                  <span className="loading-step-art" aria-hidden="true">
                    {state === "waiting" ? (
                      <span className="loading-step-empty px">?</span>
                    ) : (
                      <PixelSprite plantName={LOADING_SPRITES[index] ?? "tomato"} scale={3} motion={state === "active" ? "grow" : "still"} />
                    )}
                  </span>
                  <span className="loading-step-number px" aria-hidden="true">No. {index + 1}</span>
                  <span>{label}</span>
                </li>
              );
            })}
          </ol>
        </Card>
      </main>
    </div>
  );
}

function TipsSection({ tips }: { tips: PlanTips | undefined }) {
  if (!tips) {
    return null;
  }

  const allGroups: { key: TipGroupKey; title: string }[] = [
    { key: "preferenceHelp", title: "Based on your preferences" },
    { key: "avoid", title: "What to avoid" },
    { key: "watering", title: "Watering wisely" },
    { key: "commonMistakes", title: "Common beginner mistakes" },
  ];
  const groups = allGroups.filter((group) => (tips[group.key] || []).length > 0);
  const columns = [
    groups.filter((_, index) => index % 2 === 0),
    groups.filter((_, index) => index % 2 === 1),
  ].filter((column) => column.length > 0);

  return (
    <section>
      <header className="notes-heading print-only">
        <h2>Tips for this garden</h2>
      </header>

      <div className="tips-columns screen-only">
        {columns.map((column, columnIndex) => (
          <div className="tips-column" key={`tips-column-${columnIndex}`}>
            {column.map((group) => (
              <article className="card-frame notes-card is-gold" key={group.key}>
                <h3>{group.title}</h3>
                {(tips[group.key] || []).map((tip: TipItem, index: number) => (
                  <div className="tip" key={`${group.key}-${index}`}>
                    <strong>{tip.title}</strong>
                    <p>{tip.detail}</p>
                  </div>
                ))}
              </article>
            ))}
          </div>
        ))}
      </div>

      <div className="print-only tips-print">
        {groups.map((group) => (
          <div key={`print-${group.key}`}>
            <strong>{group.title}</strong>
            {(tips[group.key] || []).map((tip: TipItem, index: number) => (
              <p key={`${group.key}-print-${index}`}>
                {tip.title}: {tip.detail}
              </p>
            ))}
          </div>
        ))}
        {tips.containerSetup ? (
          <div>
            <strong>Container setup: {tips.containerSetup.popularContainer}</strong>
            <p>{tips.containerSetup.popularityReason}</p>
            <p>Compost: {tips.containerSetup.compostAdvice}</p>
            <p>Drainage: {tips.containerSetup.drainageAdvice}</p>
          </div>
        ) : null}
      </div>

      {tips.containerSetup ? (
        <article className="card-frame notes-card is-blue container-setup screen-only">
          <p className="container-setup-kicker">Container setup for your area</p>
          <h3>{tips.containerSetup.popularContainer}</h3>
          <p>{tips.containerSetup.popularityReason}</p>
          <div className="container-setup-columns">
            <div>
              <h4>Set it up</h4>
              <ol>
                {tips.containerSetup.setupSteps.map((step: string, index: number) => (
                  <li key={`setup-${index}`}>{step}</li>
                ))}
              </ol>
            </div>
            <div>
              <h4>Compost</h4>
              <p>{tips.containerSetup.compostAdvice}</p>
              <h4>Drainage</h4>
              <p>{tips.containerSetup.drainageAdvice}</p>
            </div>
          </div>
        </article>
      ) : null}
    </section>
  );
}

/** The plan with Starter or Ambitious amounts, its planting guide counts kept in step. */
function planWithAmounts(plan: GardenPlan, amounts: AmountsMode): GardenPlan {
  const layout = applyAmounts(plan.layout, amounts);
  const byName = new Map<string, number>();
  layout.plants.forEach((plant) => {
    const key = plant.name.toLowerCase();
    byName.set(key, (byName.get(key) || 0) + (Number(plant.quantity) || 1));
  });
  return {
    ...plan,
    layout,
    plantingGuide: plan.plantingGuide.map((item) => ({ ...item, quantity: byName.get(item.plantName.toLowerCase()) || 0 })),
  };
}

/** Older saved albums carry the old "Custom planning is off" wording; show today's. */
function planWarning(result: StoredPlannerResult): string {
  const warning = result.apiWarning || "";
  return /custom planning is off/i.test(warning) ? AI_OFF_WARNING : warning;
}

const STARTER_PLAN_SOURCES = new Set(["fallback-example", "starter-plan"]);

/** "Starter plan", "Saved result", or "AI plan · Gemini"; empty before a plan exists. */
function planSourceLabel(result: StoredPlannerResult | null): { kind: "starter" | "cached" | "ai" | ""; label: string } {
  if (!result?.plan || !result.modelUsed) {
    return { kind: "", label: "" };
  }
  if (STARTER_PLAN_SOURCES.has(result.modelUsed)) {
    return { kind: "starter", label: "Starter plan" };
  }
  if (result.cached) {
    return { kind: "cached", label: "Saved result" };
  }
  // Provider names look like "gemini:gemini-3.6-flash"; show the readable provider part.
  const provider = String(result.modelUsed).split(":")[0];
  return { kind: "ai", label: `AI plan · ${provider.charAt(0).toUpperCase()}${provider.slice(1)}` };
}

/** Keeps the plan in this tab and saves it to the device's albums ("created" the first time). */
function persistResult(result: StoredPlannerResult) {
  writeSessionJson(PLANNER_RESULT_KEY, result);
  return saveAlbum(result);
}

// Matches the ids the planting guide gives its cards (see normalizeGuide / guideEntryFromFacts).
function guideIdFor(plantName: string) {
  return `guide-${slugify(plantName)}`;
}

export default function PlannerResultPage() {
  const [result, setResult] = useState<StoredPlannerResult | null>(null);
  const [status, setStatus] = useState("idle");
  const [progress, setProgress] = useState<PlanProgressEvent | null>(null);
  const [apiError, setApiError] = useState("");
  const [hydrated, setHydrated] = useState(false);
  // "Saved to your albums" shows once, when a plan first lands in the albums; reopening one stays quiet.
  const [savedNote, setSavedNote] = useState(false);

  // Handlers read the latest result from here, so saving (which notifies the nav's album count)
  // happens in the event handler, never inside a setState updater during render.
  const resultRef = useRef<StoredPlannerResult | null>(null);
  useEffect(() => {
    resultRef.current = result;
  }, [result]);

  /** This tab's garden, or the saved copy when another tab changed it later. Every change starts from it. */
  function latestResult() {
    const own = resultRef.current;
    return own && loadGardenProgress(newerResult(own, savedCopy(own)), readLocalJson);
  }

  function commitResult(change: StoredPlannerResult) {
    const nextResult = { ...change, updatedAt: new Date().toISOString() };
    resultRef.current = nextResult;
    // First, so the screen keeps up even if the browser refuses to store it.
    setResult(nextResult);
    noteSaved(persistResult(nextResult));
  }

  // Changes to the plants on this visit, latest last: each can be undone until the page is left.
  const [steps, setSteps] = useState<GardenStep[]>([]);

  function changePlants(kind: StepKind, previous: StoredPlannerResult, next: StoredPlannerResult) {
    setSteps((current) => addStep(current, kind, previous, next));
    commitResult(next);
  }

  function handleUndo() {
    const latest = latestResult();
    if (!latest) return;
    const step = undoableStep(steps, latest);
    if (!step) {
      // Another tab changed the garden and this one hadn't heard: show that instead.
      setResult(latest);
      showNotice("This garden was changed in another tab.");
      return;
    }
    setSteps(steps.slice(0, -1));
    commitResult(stepBack(latest, step));
    showNotice(UNDONE[step.kind]);
  }

  // A plan the browser won't store would otherwise be lost silently; say so once per visit.
  const warnedUnsaved = useRef(false);
  const noteSaved = useCallback((outcome: ReturnType<typeof saveAlbum>) => {
    if (outcome === "created") setSavedNote(true);
    if (outcome === null && !warnedUnsaved.current) {
      warnedUnsaved.current = true;
      showNotice("This garden couldn't be saved: your browser's storage is full or turned off.");
    }
  }, []);

  useEffect(() => {
    setResult(readStoredResult());
    setHydrated(true);
  }, []);

  // Another tab may change this garden while it's open here. A frozen tab misses the storage event,
  // so look again when it comes back.
  useEffect(() => {
    const adoptNewer = () => {
      const own = resultRef.current;
      const saved = own && newerResult(own, savedCopy(own));
      if (!saved || saved === own) return;
      resultRef.current = saved;
      writeSessionJson(PLANNER_RESULT_KEY, saved);
      setResult(saved);
    };
    window.addEventListener("storage", adoptNewer);
    window.addEventListener("pageshow", adoptNewer);
    document.addEventListener("visibilitychange", adoptNewer);
    return () => {
      window.removeEventListener("storage", adoptNewer);
      window.removeEventListener("pageshow", adoptNewer);
      document.removeEventListener("visibilitychange", adoptNewer);
    };
  }, []);

  useEffect(() => {
    if (!result?.plannerInput || result.plan || status !== "idle") {
      return;
    }
    const currentResult = result;
    const plannerInput = result.plannerInput;

    async function generatePlan() {
      setStatus("loading");
      setApiError("");

      try {
        const response = await fetch("/api/generate-garden-plan", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/x-ndjson" },
          body: JSON.stringify({ plannerInput }),
        });
        // Validation errors still come back as plain JSON; success streams progress events.
        const data: GenerateResponse = response.headers.get("content-type")?.includes("application/x-ndjson")
          ? await readPlanStream(response, (event: PlanProgressEvent) => setProgress(event))
          : await response.json();

        if (!response.ok || !data.plan) {
          throw new Error(data.error || "Failed to generate a garden plan.");
        }

        const amounts = defaultAmounts(currentResult.plannerInput?.experience);
        const madeAt = new Date().toISOString();
        const nextResult: StoredPlannerResult = {
          ...currentResult,
          plan: planWithAmounts(data.plan, amounts),
          amounts,
          modelUsed: data.modelUsed || "unknown",
          apiWarning: data.warning || "",
          climate: data.climate || null,
          cached: Boolean(data.cached),
          chat: [],
          aiGeneratedAt: madeAt,
          updatedAt: madeAt,
          ...startProgress(madeAt),
        };
        noteSaved(persistResult(nextResult));
        setResult(nextResult);
        setStatus("success");
      } catch (error) {
        setApiError(error instanceof Error ? error.message : "Failed to generate a garden plan.");
        setStatus("error");
      }
    }

    generatePlan();
  }, [result, status, noteSaved]);

  function loadStarterPlan() {
    const plan = result?.plannerInput
      ? createFallbackGardenPlan(result.plannerInput, { climate: result.climate || null })
      : createExampleGardenPlan();
    const amounts = defaultAmounts(result?.plannerInput?.experience);
    const madeAt = new Date().toISOString();
    const nextResult: StoredPlannerResult = {
      ...result,
      generatedAt: result?.generatedAt || new Date().toISOString(),
      selectedPlants: result?.selectedPlants || ["Vegetables", "Herbs", "Flowers"],
      plan: plan ? planWithAmounts(plan, amounts) : plan,
      amounts,
      modelUsed: "starter-plan",
      apiWarning: "",
      cached: false,
      chat: [],
      aiGeneratedAt: madeAt,
      updatedAt: madeAt,
      ...startProgress(madeAt),
    };
    noteSaved(persistResult(nextResult));
    setResult(nextResult);
    setStatus("success");
  }

  function handleSketchLayoutChange(nextLayout: Layout) {
    const previous = latestResult();
    if (!previous?.plan) {
      return;
    }
    const quantityByPlant = new Map<string, number>();
    nextLayout.plants.forEach((plant) => {
      const key = plant.name.toLowerCase();
      quantityByPlant.set(
        key,
        (quantityByPlant.get(key) || 0) + (Number(plant.quantity) || 1),
      );
    });
    const nextResult: StoredPlannerResult = {
      ...previous,
      plan: {
        ...previous.plan,
        layout: nextLayout,
        plantingGuide: previous.plan.plantingGuide.map((item) => ({
          ...item,
          quantity: quantityByPlant.get(item.plantName.toLowerCase()) || 0,
        })),
      },
    };
    changePlants("change", previous, nextResult);
  }

  function handleAmountsChange(amounts: AmountsMode) {
    const previous = latestResult();
    if (!previous?.plan || previous.amounts === amounts) {
      return;
    }
    changePlants("change", previous, { ...previous, amounts, plan: planWithAmounts(previous.plan, amounts) });
  }

  function updatePlan(kind: StepKind, transform: PlanTransform) {
    const previous = latestResult();
    if (!previous?.plan) {
      return;
    }
    changePlants(kind, previous, {
      ...previous,
      plan: transform(previous.plan, { climate: currentClimate(previous.climate, freshClimate) }),
    });
  }

  function updateProgress(change: (current: StoredPlannerResult) => StoredPlannerResult) {
    const previous = latestResult();
    if (previous) commitResult(change(previous));
  }

  function handleSwapPlant(plantId: string, plantName: string) {
    updatePlan("swap", (current, options) => swapPlant(current, plantId, plantName, options));
  }

  function handleSwapZones(firstId: string, secondId: string) {
    updatePlan("swap", (current, options) => swapZones(current, firstId, secondId, options));
  }

  function handleShuffle() {
    updatePlan("shuffle", (current, options) => shufflePlan(current, options));
  }

  function handleChatMessagesChange(nextMessages: ChatMessage[]) {
    const previous = latestResult();
    if (!previous) {
      return;
    }
    commitResult({ ...previous, chat: nextMessages });
  }

  // Guides live on the plant cards as folded details: open the card's guide, then scroll to it.
  function scrollToGuide(guideId: string) {
    const target = document.getElementById(guideId);
    if (target instanceof HTMLDetailsElement) {
      target.open = true;
    }
    const card = target?.closest(".album-card") ?? target;
    card?.scrollIntoView({ behavior: "smooth", block: "center" });
    // Flash the card so it stands out in the grid; restarting the class replays the flash.
    card?.classList.remove("is-spotlit");
    void (card as HTMLElement | null)?.offsetWidth;
    card?.classList.add("is-spotlit");
    window.setTimeout(() => card?.classList.remove("is-spotlit"), 2400);
  }

  const planId = result?.aiGeneratedAt || result?.generatedAt;
  const freshClimate = useFreshClimate(result?.plan ? result.plannerInput?.zipCode : undefined, planId);
  const climate = useMemo(() => currentClimate(result?.climate, freshClimate), [result?.climate, freshClimate]);
  // The saved plan keeps its timing from the day it was made; what's shown follows today's date.
  const savedPlan = result?.plan;
  const plan = useMemo(
    () => savedPlan && planId
      ? { ...savedPlan, plantingGuide: refreshGuideTiming(savedPlan.plantingGuide, climate, new Date(planId)) }
      : savedPlan,
    [savedPlan, climate, planId],
  );

  const undoable = useMemo(() => (result ? undoableStep(steps, result) : undefined), [steps, result]);

  // A new plan is a new album page: +XP once per plan.
  useEffect(() => {
    if (!plan || !planId) {
      return;
    }
    const kinds = new Set(plan.layout.plants.map((item) => item.name.toLowerCase())).size;
    recordProgress({ kind: "plan-created", key: `plan:${planId}`, detail: { plantKinds: kinds } });
  }, [plan, planId]);

  // Every plan is saved to this device's albums (also covers plans opened from an older session).
  useEffect(() => {
    if (result?.plan) {
      noteSaved(saveAlbum(result));
    }
  }, [result, noteSaved]);
  const editHref = result?.plannerInput
    ? `/planner?edit=1&type=${encodeURIComponent(result.plannerInput.gardenType)}#planner`
    : "/planner?edit=1#planner";
  const isGenerating =
    !hydrated ||
    Boolean(
      result?.plannerInput &&
      !result.plan &&
      (status === "idle" || status === "loading"),
    );

  if (isGenerating) {
    return <GardenLoadingPage input={result?.plannerInput} progress={progress} />;
  }

  return (
    <div>
      <SiteTopBar
        // Without a plan there are two buttons here, and phones have room for only those.
        badge={Boolean(plan)}
        links={<NavAlbumsLink />}
        action={
          <>
            {/* With a plan, "Edit inputs" is in the album toolbar instead. */}
            {plan ? null : <Button variant="secondary" asChild><a href={editHref}>Edit Inputs</a></Button>}
            <Button asChild>
              <a href="/planner">
                {plan ? <Leaf size={17} strokeWidth={2.3} aria-hidden="true" /> : null}
                Start Over
              </a>
            </Button>
          </>
        }
      />

      <main className={plan ? "look-album" : undefined}>
        {plan && result ? (
          <div className="result-container">
            <AlbumDashboard
              plan={plan}
              climate={climate}
              plannerInput={result.plannerInput}
              sourceLabel={planSourceLabel(result).label}
              warning={planWarning(result)}
              recommendedSetup={
                result.plannerInput?.gardenType === "any" && plan.recommendedGardenType
                  ? getGardenMethodLabel(plan.recommendedGardenType)
                  : undefined
              }
              inputSummary={result.plannerInput ? inputSummary(result.plannerInput) : ""}
              editHref={editHref}
              canShuffle={Object.values(plan.alternatives || {}).some((list) => list.length > 0)}
              onShuffle={handleShuffle}
              undo={undoable ? { label: `Undo ${undoable.kind}`, run: handleUndo } : undefined}
              onCalendar={() => downloadPlantingCalendar(plan, climate)}
              onPrint={() => window.print()}
              onSwapPlant={handleSwapPlant}
              onSwapZones={handleSwapZones}
              onLayoutChange={handleSketchLayoutChange}
              onOpenGuide={(plantItem) => scrollToGuide(guideIdFor(plantItem.name))}
              savedNote={savedNote}
              stamps={result.stamps ?? {}}
              quests={result.quests ?? []}
              progressKey={result.progressKey ?? planId ?? ""}
              onStamp={(name, stamp) => updateProgress((current) => toggleStamp(current, name, stamp))}
              onQuest={(name) => updateProgress((current) => toggleQuest(current, name))}
              amounts={result.amounts ?? "ambitious"}
              onAmountsChange={handleAmountsChange}
            />
          </div>
        ) : (
          <div className="result-container result-without-plan">
            <h1 className="result-title">Garden Blueprint</h1>
            <p className="result-lead">{inputSummary(result?.plannerInput)}</p>
            <Card variant="sheet" className="result-message">
              {result ? (
                <>
                  {apiError ? <p className="result-error" role="alert">{apiError}</p> : null}
                  <Button variant="secondary" onClick={loadStarterPlan}>Use Starter Plan</Button>
                </>
              ) : (
                <>
                  <p className="result-missing">No planner inputs were found.</p>
                  <Button asChild><a href="/planner">Open Planner</a></Button>
                  <Button variant="secondary" onClick={loadStarterPlan}>View Example</Button>
                </>
              )}
            </Card>
          </div>
        )}

        {plan && result ? (
          <div className="result-container">
            <section className="notes-tabs" aria-labelledby="notes-title">
              <h2 id="notes-title" className="notes-title">Garden notes</h2>
              <Tabs.Root defaultValue="shopping">
                <Tabs.List label="Garden notes">
                  <Tabs.Tab value="shopping">Shopping list</Tabs.Tab>
                  <Tabs.Tab value="neighbors">Neighbors</Tabs.Tab>
                  <Tabs.Tab value="tips">Tips</Tabs.Tab>
                  <Tabs.Tab value="rotation">Crop rotation</Tabs.Tab>
                </Tabs.List>
                <Tabs.Panel value="shopping"><ShoppingList layout={plan.layout} /></Tabs.Panel>
                <Tabs.Panel value="neighbors">
                  <NeighborCheck layout={plan.layout} pairingTips={plan.tips?.companionPlanting || []} />
                </Tabs.Panel>
                <Tabs.Panel value="tips"><TipsSection tips={plan.tips} /></Tabs.Panel>
                <Tabs.Panel value="rotation">
                  <CropRotation
                    plan={plan}
                    planId={result.aiGeneratedAt || result.generatedAt}
                    zipCode={result.plannerInput?.zipCode}
                    onApplySwap={handleSwapPlant}
                  />
                </Tabs.Panel>
              </Tabs.Root>
            </section>
            <GardenChat
              plan={plan}
              climate={climate}
              messages={result.chat || []}
              onMessagesChange={handleChatMessagesChange}
              onApplySwap={handleSwapPlant}
            />
          </div>
        ) : null}
      </main>

      <SiteFooter />
    </div>
  );
}
