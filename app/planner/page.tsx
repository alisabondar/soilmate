"use client";

import { Button, Checkbox, Field, FieldGroup, Input, Select, Textarea } from "@soilmate/ui";
import { Copy, Info, Plus, Sparkles, Trash2 } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import type { FormEvent } from "react";
import NavAlbumsLink from "../components/albums/NavAlbumsLink";
import SiteFooter from "../components/site/SiteFooter";
import SiteTopBar from "../components/site/SiteTopBar";
import SunSidePicker from "../components/SunSidePicker";
import PixelSprite from "../components/PixelSprite";
import { RosieSays } from "../components/RosieSays";
import { EXPERIENCE_OPTIONS } from "../../lib/experience";
import "../components/card-frame.art.css";
import "./planner.css";
import "./planner.art.css";
import {
  firstInvalidStep,
  PLANNER_STEPS,
  validate,
  validateStep,
} from "../../lib/planner-validation";
import {
  GARDEN_TYPE_OPTIONS,
  SUN_EXPOSURE_OPTIONS,
  getAreaCopy,
  getAreaId,
  getAreaName,
  getGardenTypeLabel,
  getSunExposureLabel,
  isGardenType,
  isRepeatableGardenType,
  PREFERENCES_MAX_LENGTH,
} from "../../lib/planner-config";
import {
  PLANNER_DRAFT_KEY,
  PLANNER_RESULT_KEY,
  readSessionJson,
  writeSessionJson,
} from "../../lib/session-storage";
import type {
  AreaSunExposure,
  GardenType,
  GrowingUnitInput,
  InGroundInput,
  PlannerFormErrors,
  PlannerFormUnit,
  PlannerFormValues,
  PlannerInput,
  StoredPlannerResult,
} from "../../lib/types";

type InGroundField = keyof PlannerFormValues["inGround"];
type UnitField = Exclude<keyof PlannerFormUnit, "id">;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

const PLANT_OPTIONS = [
  {
    key: "flowers",
    sprite: "Marigold",
    label: "Flowers",
    examples: "Example: marigolds, zinnias, black-eyed susans",
  },
  {
    key: "vegetables",
    sprite: "Tomato",
    label: "Vegetables",
    examples: "Example: tomatoes, peppers, carrots",
  },
  {
    key: "herbs",
    sprite: "Basil",
    label: "Herbs",
    examples: "Example: basil, thyme, cilantro",
  },
  {
    key: "medicinal",
    sprite: "Sunflower",
    label: "Medicinal Plants",
    examples: "Example: echinacea, chamomile, calendula",
  },
  {
    key: "basic",
    sprite: "Lettuce",
    label: "Easy-Care Plants",
    examples: "Example: hardy greens and beginner-friendly starters",
  },
];

const PLOT_STYLE_OPTIONS = [
  { value: "single", label: "One continuous plot" },
  { value: "sections", label: "Divide it into sections" },
];

const ALL_KEY = "all";

const INITIAL_FORM: PlannerFormValues = {
  zipCode: "",
  experience: "first",
  gardenType: "",
  preferences: "",
  plantTypes: [],
  inGround: {
    width: "",
    length: "",
    sunniestSide: "",
    plotStyle: "single",
    sectionCount: "2",
  },
  units: [
    {
      id: "garden-unit-1",
      width: "",
      length: "",
      sunExposure: "",
    },
  ],
};

function createUnit(): PlannerFormUnit {
  return {
    id: `garden-unit-${crypto.randomUUID()}`,
    width: "",
    length: "",
    sunExposure: "",
  };
}

function formFromPlannerInput(input: Partial<PlannerInput> | undefined): PlannerFormValues | null {
  const gardenType = isGardenType(input?.gardenType)
    ? input.gardenType
    : GARDEN_TYPE_OPTIONS.find(({ label }) => label === input?.gardenTypeLabel)?.value ||
      (input?.gardenTypeLabel?.startsWith("Any") ? "any" : "");
  if (!gardenType) {
    return null;
  }

  return {
    zipCode: input?.zipCode || "",
    experience: input?.experience ?? "first",
    gardenType,
    preferences: input?.preferences || "",
    plantTypes: Array.isArray(input?.plantTypes) ? input.plantTypes : [],
    inGround: input?.inGround
      ? {
          width: String(input.inGround.width ?? ""),
          length: String(input.inGround.length ?? ""),
          sunniestSide: input.inGround.sunniestSide || "",
          plotStyle: input.inGround.plotStyle || "single",
          sectionCount: String(input.inGround.sectionCount || 2),
        }
      : { ...INITIAL_FORM.inGround },
    units: input?.units?.length
      ? input.units.map((unit: GrowingUnitInput, index: number) => ({
          id: `restored-unit-${index + 1}`,
          width: String(unit.width ?? ""),
          length: String(unit.length ?? ""),
          sunExposure: unit.sunExposure || "",
        }))
      : INITIAL_FORM.units.map((unit) => ({ ...unit })),
  };
}

function formFromDraft(value: unknown): PlannerFormValues | null {
  if (!isRecord(value) || !value.gardenType || !Array.isArray(value.plantTypes)) {
    return null;
  }
  // Drafts are written by this page from PlannerFormValues; trust the shape once the keys are present.
  const draft = value as Partial<PlannerFormValues>;
  return {
    ...INITIAL_FORM,
    ...draft,
    inGround: { ...INITIAL_FORM.inGround, ...(draft.inGround || {}) },
    units: Array.isArray(draft.units) && draft.units.length
      ? draft.units.map((unit: PlannerFormUnit, index: number) => ({
          ...unit,
          id: `restored-unit-${index + 1}`,
        }))
      : INITIAL_FORM.units.map((unit) => ({ ...unit })),
  };
}

function PlannerRestoreLoading() {
  return (
    <div className="planner" aria-busy="true">
      <SiteTopBar badge={false} />
      <main className="planner-opening" aria-label="Loading saved planner inputs">
        <div className="planner-opening-card">
          <div className="planner-opening-art" aria-hidden="true">
            <PixelSprite plantName="Lettuce" scale={4} motion="grow" />
          </div>
          <p>Opening your album...</p>
        </div>
      </main>
    </div>
  );
}

function PlannerForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [formValues, setFormValues] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState<PlannerFormErrors>({});
  const [step, setStep] = useState(0);
  const [maxStep, setMaxStep] = useState(0);
  const shouldRestore = searchParams.get("edit") === "1";
  const [restoreComplete, setRestoreComplete] = useState(!shouldRestore);
  const requestedType = searchParams.get("type");
  const requestedGardenType = isGardenType(requestedType) ? requestedType : "";

  useEffect(() => {
    if (!shouldRestore) {
      setRestoreComplete(true);
      return;
    }

    const savedDraft = readSessionJson(PLANNER_DRAFT_KEY);
    const savedResult: unknown = readSessionJson(PLANNER_RESULT_KEY);
    const savedInput = isRecord(savedResult) && isRecord(savedResult.plannerInput)
      ? (savedResult.plannerInput as Partial<PlannerInput>)
      : undefined;
    const restoredForm = formFromDraft(savedDraft) || formFromPlannerInput(savedInput);

    // Editing an existing plan: every step already has values, so all are reachable.
    if (restoredForm) {
      setMaxStep(PLANNER_STEPS.length - 1);
    }
    setFormValues((previous) => ({
      ...(restoredForm || previous),
      gardenType: requestedGardenType || restoredForm?.gardenType || previous.gardenType,
    }));

    const restoreTimer = window.setTimeout(() => {
      setRestoreComplete(true);
    }, 300);

    return () => window.clearTimeout(restoreTimer);
  }, [requestedGardenType, shouldRestore]);

  // Editing a field clears its error; the rest stay until the next Next or Generate.
  function clearError(key: string) {
    setErrors((previous) => {
      if (!(key in previous)) {
        return previous;
      }
      const next = { ...previous };
      delete next[key];
      return next;
    });
  }

  function updateField<K extends keyof PlannerFormValues>(field: K, value: PlannerFormValues[K]) {
    clearError(field);
    setFormValues((prev) => ({ ...prev, [field]: value }));
  }

  function updateInGround(field: InGroundField, value: string) {
    clearError(`inGround.${field}`);
    setFormValues((prev) => ({
      ...prev,
      inGround: { ...prev.inGround, [field]: value },
    }));
  }

  function updateUnit(unitId: string, field: UnitField, value: string) {
    clearError(`unit.${unitId}.${field}`);
    setFormValues((prev) => ({
      ...prev,
      units: prev.units.map((unit) =>
        unit.id === unitId ? { ...unit, [field]: value } : unit,
      ),
    }));
  }

  function addUnit() {
    setFormValues((prev) => ({ ...prev, units: [...prev.units, createUnit()] }));
  }

  /** Adds a copy of a card (same size and sun) right after it, for gardens with matching beds. */
  function duplicateUnit(unitId: string) {
    setFormValues((prev) => {
      const index = prev.units.findIndex((unit) => unit.id === unitId);
      if (index < 0) {
        return prev;
      }
      const copy = { ...prev.units[index], id: createUnit().id };
      return { ...prev, units: [...prev.units.slice(0, index + 1), copy, ...prev.units.slice(index + 1)] };
    });
  }

  function removeUnit(unitId: string) {
    setFormValues((prev) => ({
      ...prev,
      units:
        prev.units.length === 1
          ? prev.units
          : prev.units.filter((unit) => unit.id !== unitId),
    }));
  }

  function togglePlant(plantKey: string) {
    if (plantKey === ALL_KEY) {
      const allSelected = PLANT_OPTIONS.every((plant) =>
        formValues.plantTypes.includes(plant.key),
      );
      updateField(
        "plantTypes",
        allSelected ? [] : PLANT_OPTIONS.map((plant) => plant.key),
      );
      return;
    }

    const nextPlants = formValues.plantTypes.includes(plantKey)
      ? formValues.plantTypes.filter((key) => key !== plantKey)
      : [...formValues.plantTypes, plantKey];
    updateField("plantTypes", nextPlants);
  }

  function goToStep(index: number) {
    setStep(index);
    setErrors({});
    document.getElementById("planner")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function goBack() {
    goToStep(Math.max(0, step - 1));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (step < PLANNER_STEPS.length - 1) {
      const stepErrors = validateStep(formValues, step);
      setErrors(stepErrors);
      if (Object.keys(stepErrors).length > 0) {
        return;
      }
      setMaxStep((previous) => Math.max(previous, step + 1));
      goToStep(step + 1);
      return;
    }

    const nextErrors = validate(formValues);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      // Earlier steps can still be invalid when they were edited after moving on.
      const invalidStep = firstInvalidStep(nextErrors);
      if (invalidStep !== step) {
        setStep(invalidStep);
      }
      return;
    }

    const selectedPlants = PLANT_OPTIONS.filter((plant) =>
      formValues.plantTypes.includes(plant.key),
    ).map((plant) => plant.label);

    // validate() passed, so the select-backed string fields hold one of their known values.
    const plannerInput: PlannerInput = {
      zipCode: formValues.zipCode.trim(),
      experience: formValues.experience,
      gardenType: formValues.gardenType as GardenType,
      gardenTypeLabel: getGardenTypeLabel(formValues.gardenType),
      plantTypes: [...formValues.plantTypes],
      selectedPlants,
      preferences: formValues.preferences.trim(),
      inGround:
        formValues.gardenType === "in_ground"
          ? {
              width: Number(formValues.inGround.width),
              length: Number(formValues.inGround.length),
              sunniestSide: formValues.inGround.sunniestSide,
              plotStyle: formValues.inGround.plotStyle as InGroundInput["plotStyle"],
              sectionCount:
                formValues.inGround.plotStyle === "sections"
                  ? Number(formValues.inGround.sectionCount)
                  : 1,
            }
          : null,
      units: isRepeatableGardenType(formValues.gardenType)
        ? formValues.units.map((unit, index) => ({
            id: getAreaId(formValues.gardenType, index),
            name: getAreaName(formValues.gardenType, index),
            width: Number(unit.width),
            length: Number(unit.length),
            sunExposure: unit.sunExposure as AreaSunExposure,
            sunExposureLabel: getSunExposureLabel(unit.sunExposure),
          }))
        : [],
    };

    const result: StoredPlannerResult = {
      generatedAt: new Date().toISOString(),
      selectedPlants,
      plannerInput,
    };

    writeSessionJson(PLANNER_DRAFT_KEY, formValues);
    writeSessionJson(PLANNER_RESULT_KEY, result);
    router.push("/planner/result");
  }

  const allChecked = PLANT_OPTIONS.every((plant) =>
    formValues.plantTypes.includes(plant.key),
  );
  const repeatableType = isRepeatableGardenType(formValues.gardenType);
  const areaCopy = getAreaCopy(formValues.gardenType);
  const hasErrors = Object.keys(errors).length > 0;

  if (!restoreComplete) {
    return <PlannerRestoreLoading />;
  }

  return (
    <div className="planner">
      <SiteTopBar links={<NavAlbumsLink />} />

      <main id="top" className="planner-main">
        <section className="planner-page-sheet planner-paper" id="planner">
          <span className="planner-rings" aria-hidden="true" />
          <h1 className="planner-title">Garden Planner</h1>
          <RosieSays mood={hasErrors ? "oops" : "curious"} live>
            {hasErrors ? "Hmm, a few answers need a look." : ROSIE_STEP_LINES[step]}
          </RosieSays>

          <form onSubmit={handleSubmit} noValidate>
            <div className="planner-progress" role="navigation" aria-label="Planner steps">
              <p className="planner-progress-count px">
                Step {step + 1} of {PLANNER_STEPS.length}
              </p>
              <ol className="planner-tabs">
                {PLANNER_STEPS.map((item, index) => (
                  <li key={item.key} className={index === step ? "is-current" : undefined}>
                    <button
                      type="button"
                      className="planner-tab"
                      onClick={() => goToStep(index)}
                      disabled={index > maxStep}
                      aria-current={index === step ? "step" : undefined}
                    >
                      <span className="planner-tab-number" aria-hidden="true">{index + 1}</span>
                      <span className="planner-tab-label">{item.title}</span>
                    </button>
                  </li>
                ))}
              </ol>
            </div>

            {step === 0 ? (
              <div className="planner-step">
                <div className="planner-fields">
                  <Field id="zip-code" label="ZIP Code" required error={errors.zipCode}>
                    <Input
                      type="text"
                      inputMode="numeric"
                      placeholder="e.g. 80205"
                      value={formValues.zipCode}
                      onChange={(event) => updateField("zipCode", event.target.value)}
                    />
                  </Field>
                  <Field id="garden-type" label="Garden Type" required error={errors.gardenType}>
                    <Select
                      value={formValues.gardenType}
                      onValueChange={(value) => updateField("gardenType", value)}
                      placeholder="Choose a garden type"
                      options={GARDEN_TYPE_OPTIONS}
                    />
                  </Field>
                </div>

                <FieldGroup label="Experience">
                  <div className="experience-options">
                    {EXPERIENCE_OPTIONS.map((option) => (
                      <label
                        key={option.value}
                        className={`experience-option${formValues.experience === option.value ? " is-checked" : ""}`}
                      >
                        <input
                          type="radio"
                          name="experience"
                          className="visually-hidden"
                          value={option.value}
                          checked={formValues.experience === option.value}
                          onChange={() => updateField("experience", option.value)}
                        />
                        <span className="experience-option-name">{option.label}</span>
                        <span className="experience-option-detail">{option.detail}</span>
                      </label>
                    ))}
                  </div>
                </FieldGroup>
              </div>
            ) : null}

            {step === 1 && formValues.gardenType === "in_ground" ? (
              <div className="planner-step planner-group">
                <FieldGroup label="In-ground plot">
                  <div className="planner-fields">
                    <Field label="Width (feet)" required error={errors["inGround.width"]}>
                      <Input
                        type="number"
                        min="1"
                        step="0.5"
                        value={formValues.inGround.width}
                        onChange={(event) => updateInGround("width", event.target.value)}
                      />
                    </Field>
                    <Field label="Length (feet)" required error={errors["inGround.length"]}>
                      <Input
                        type="number"
                        min="1"
                        step="0.5"
                        value={formValues.inGround.length}
                        onChange={(event) => updateInGround("length", event.target.value)}
                      />
                    </Field>
                    <div className="planner-wide-field">
                      <FieldGroup label="Which side gets the most sun?" required error={errors["inGround.sunniestSide"]}>
                        <SunSidePicker
                          value={formValues.inGround.sunniestSide}
                          onChange={(value) => updateInGround("sunniestSide", value)}
                          invalid={Boolean(errors["inGround.sunniestSide"])}
                        />
                      </FieldGroup>
                    </div>
                    <Field label="Plot layout" required>
                      <Select
                        value={formValues.inGround.plotStyle}
                        onValueChange={(value) => updateInGround("plotStyle", value)}
                        options={PLOT_STYLE_OPTIONS}
                      />
                    </Field>
                    {formValues.inGround.plotStyle === "sections" ? (
                      <Field label="Number of sections" required error={errors["inGround.sectionCount"]}>
                        <Input
                          type="number"
                          min="2"
                          max="12"
                          step="1"
                          value={formValues.inGround.sectionCount}
                          onChange={(event) => updateInGround("sectionCount", event.target.value)}
                        />
                      </Field>
                    ) : null}
                  </div>
                </FieldGroup>
              </div>
            ) : null}

            {step === 1 && repeatableType ? (
              <div className="planner-step planner-group">
                <FieldGroup label={`${areaCopy.formLabel} details`}>
                  <div className="planner-beds">
                    {formValues.units.map((unit, index) => {
                      const bedName = `${areaCopy.formLabel} ${index + 1}`;
                      return (
                        <article className="planner-bed card-frame" key={unit.id}>
                          <div className="planner-bed-head">
                            <h2>{bedName}</h2>
                            <div className="planner-bed-actions">
                              <Button variant="quiet" size="sm" onClick={() => duplicateUnit(unit.id)} aria-label={`Duplicate ${bedName.toLowerCase()}`}>
                                <Copy size={16} aria-hidden="true" />
                                Duplicate
                              </Button>
                              {formValues.units.length > 1 ? (
                                <Button variant="quiet" tone="danger" size="sm" onClick={() => removeUnit(unit.id)} aria-label={`Remove ${bedName.toLowerCase()}`}>
                                  <Trash2 size={16} aria-hidden="true" />
                                  Remove
                                </Button>
                              ) : null}
                            </div>
                          </div>
                          <div className="planner-bed-fields">
                            <Field label="Width (feet)" required error={errors[`unit.${unit.id}.width`]}>
                              <Input
                                type="number"
                                min="0.5"
                                step="0.5"
                                value={unit.width}
                                onChange={(event) => updateUnit(unit.id, "width", event.target.value)}
                              />
                            </Field>
                            <Field label="Length (feet)" required error={errors[`unit.${unit.id}.length`]}>
                              <Input
                                type="number"
                                min="0.5"
                                step="0.5"
                                value={unit.length}
                                onChange={(event) => updateUnit(unit.id, "length", event.target.value)}
                              />
                            </Field>
                            <Field label="Sun exposure" required error={errors[`unit.${unit.id}.sunExposure`]}>
                              <Select
                                value={unit.sunExposure}
                                onValueChange={(value) => updateUnit(unit.id, "sunExposure", value)}
                                options={SUN_EXPOSURE_OPTIONS}
                                placeholder="Choose exposure"
                              />
                            </Field>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                  <button type="button" className="planner-empty-sleeve planner-add-bed" onClick={addUnit}>
                    <Plus size={17} aria-hidden="true" />
                    Add another {areaCopy.singular}
                  </button>
                </FieldGroup>
              </div>
            ) : null}

            {step === 2 ? (
              <div className="planner-step planner-group">
                <FieldGroup label="What would you like to grow?" required error={errors.plantTypes}>
                  <div className="plant-cards">
                    {PLANT_OPTIONS.map((plant) => {
                      const chosen = formValues.plantTypes.includes(plant.key);
                      return (
                        <div
                          key={plant.key}
                          className={`plant-card card-frame${chosen ? " is-checked" : ""}`}
                          // The whole card toggles; the checkbox row handles its own clicks.
                          onClick={(event) => {
                            if (!(event.target as Element).closest(".plant-card-check")) togglePlant(plant.key);
                          }}
                        >
                          <span className="plant-card-art" aria-hidden="true">
                            <PixelSprite plantName={plant.sprite} scale={3} motion="sway" />
                          </span>
                          <span className="plant-card-stamp" aria-hidden="true">In your album</span>
                          <Checkbox
                            className="plant-card-check"
                            checked={chosen}
                            onCheckedChange={() => togglePlant(plant.key)}
                            label={plant.label}
                          >
                            <span className="plant-card-help">
                              <Info size={15} aria-hidden="true" />
                              <span className="plant-card-tooltip">{plant.examples}</span>
                            </span>
                          </Checkbox>
                        </div>
                      );
                    })}
                    {/* The sixth card in the grid. */}
                    <Checkbox
                      className="planner-empty-sleeve"
                      checked={allChecked}
                      onCheckedChange={() => togglePlant(ALL_KEY)}
                      label="All of the above"
                    />
                  </div>
                </FieldGroup>

                <Field label="Preferences (optional)">
                  <Textarea
                    rows={4}
                    maxLength={PREFERENCES_MAX_LENGTH}
                    placeholder="Tomatoes, pollinator-friendly, drought-tolerant, budget-friendly..."
                    value={formValues.preferences}
                    onChange={(event) => updateField("preferences", event.target.value)}
                  />
                </Field>
              </div>
            ) : null}

            <div className="planner-actions">
              {step > 0 ? <Button size="lg" variant="secondary" className="planner-back" onClick={goBack}>Back</Button> : null}
              <Button size="lg" type="submit" className="planner-next">
                {step < PLANNER_STEPS.length - 1 ? (
                  `Next: ${PLANNER_STEPS[step + 1].title}`
                ) : (
                  <>
                    <Sparkles size={18} strokeWidth={2.3} aria-hidden="true" />
                    Generate My Garden
                  </>
                )}
              </Button>
            </div>
          </form>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

/** What Rosie says at each planner step (mockup copy, 2026-12-05). */
const ROSIE_STEP_LINES = [
  "Hi, I'm Rosie! Three quick steps and your garden is ready. First, where is it? Your ZIP code tells me your zone and frost dates.",
  "How big is each bed and which side gets the most sun?",
  "Tap the plants you'd love to grow. Got favorites or needs, like drought-tolerant plants? Add them under Preferences.",
];

export default function PlannerPage() {
  return (
    <Suspense fallback={<div className="planner" aria-busy="true" />}>
      <PlannerForm />
    </Suspense>
  );
}
