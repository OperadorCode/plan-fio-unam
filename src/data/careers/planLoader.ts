import type { StudyPlan, EquivalenceRule, Course } from "../../types";
import type { CreditSystemData } from "../../types/creditSystem";
import { DEFAULT_PLAN_BY_CAREER, TRANSITION_METADATA } from "./metadata";

export interface LoadedTransitionBundle {
  equivalencies: EquivalenceRule[];
  targetPlan: StudyPlan;
  originPlan: StudyPlan;
  creditsData: CreditSystemData;
  intermediateTitle: string;
  intermediateTitleFlag: keyof Course;
  sourcePlanYear: number;
  config: {
    targetPlanId: string;
  };
}

const planCache = new Map<string, StudyPlan>();
const transitionCache = new Map<string, LoadedTransitionBundle>();

export const primeStudyPlanCache = (plans: Record<string, StudyPlan>) => {
  Object.entries(plans).forEach(([id, plan]) => {
    planCache.set(id, plan);
  });
};

export const getCachedStudyPlan = (
  planId?: string,
  careerId?: string
): StudyPlan | undefined => {
  if (planId && planCache.has(planId)) {
    return planCache.get(planId);
  }
  if (careerId) {
    const defaultId = DEFAULT_PLAN_BY_CAREER[careerId];
    if (defaultId && planCache.has(defaultId)) {
      return planCache.get(defaultId);
    }
  }
  return undefined;
};

const planImporters: Record<string, () => Promise<StudyPlan>> = {
  "computacion-2018": () =>
    import("./computacion/plan2018").then((m) => m.computacion2018),
  "civil-2013": () => import("./civil/plan2013").then((m) => m.civil2013),
  "civil-2025": () => import("./civil/plan2025").then((m) => m.civil2025),
  "electromecanica-2013": () =>
    import("./electromecanica/plan2013").then((m) => m.electromecanica2013),
  "electromecanica-2025": () =>
    import("./electromecanica/plan2025").then((m) => m.electromecanica2025),
  "electronica-2013": () =>
    import("./electronica/plan2013").then((m) => m.electronica2013),
  "electronica-2025": () =>
    import("./electronica/plan2025").then((m) => m.electronica2025),
  "industrial-2013": () =>
    import("./industrial/plan2013").then((m) => m.industrial2013),
  "industrial-2025": () =>
    import("./industrial/plan2025").then((m) => m.industrial2025),
  "mecatronica-2020": () =>
    import("./mecatronica/plan2020").then((m) => m.mecatronica2020),
  "licenciatura-2012": () =>
    import("./higiene_seguridad/plan2012").then((m) => m.higiene2012),
};

export const loadStudyPlan = async (
  planId: string,
  fallbackCareerId?: string
): Promise<StudyPlan | null> => {
  const targetId = planImporters[planId]
    ? planId
    : fallbackCareerId
      ? DEFAULT_PLAN_BY_CAREER[fallbackCareerId]
      : undefined;

  if (!targetId) return null;

  const cached = planCache.get(targetId);
  if (cached) return cached;

  const importer = planImporters[targetId];
  if (!importer) return null;

  const loaded = await importer();
  planCache.set(targetId, loaded);
  return loaded;
};

export const getCachedTransitionBundle = (
  careerId: string
): LoadedTransitionBundle | undefined => transitionCache.get(careerId);

export const loadTransitionBundle = async (
  careerId: string
): Promise<LoadedTransitionBundle | null> => {
  const meta = TRANSITION_METADATA[careerId];
  if (!meta) return null;

  const cached = transitionCache.get(careerId);
  if (cached) return cached;

  let equivalencies: EquivalenceRule[] = [];
  let creditsData: CreditSystemData | null = null;

  if (careerId === "civil") {
    const [eqMod, credMod] = await Promise.all([
      import("./civil/equivalencias"),
      import("./civil/creditos2025"),
    ]);
    equivalencies = eqMod.civilEquivalencias;
    creditsData = credMod.creditos2025;
  } else if (careerId === "electromecanica") {
    const [eqMod, credMod] = await Promise.all([
      import("./electromecanica/equivalencias"),
      import("./electromecanica/creditos2025"),
    ]);
    equivalencies = eqMod.electromecanicaEquivalencias;
    creditsData = credMod.creditos2025;
  } else if (careerId === "electronica") {
    const [eqMod, credMod] = await Promise.all([
      import("./electronica/equivalencias"),
      import("./electronica/creditos2025"),
    ]);
    equivalencies = eqMod.electronicaEquivalencias;
    creditsData = credMod.creditos2025;
  } else if (careerId === "industrial") {
    const [eqMod, credMod] = await Promise.all([
      import("./industrial/equivalencias"),
      import("./industrial/creditos2025"),
    ]);
    equivalencies = eqMod.industrialEquivalencias;
    creditsData = credMod.creditos2025;
  }

  const [targetPlan, originPlan] = await Promise.all([
    loadStudyPlan(meta.targetPlanId),
    loadStudyPlan(meta.originPlanId),
  ]);

  if (!targetPlan || !originPlan || !creditsData) return null;

  const bundle: LoadedTransitionBundle = {
    equivalencies,
    targetPlan,
    originPlan,
    creditsData,
    intermediateTitle: meta.intermediateTitle,
    intermediateTitleFlag: meta.intermediateTitleFlag,
    sourcePlanYear: meta.sourcePlanYear,
    config: {
      targetPlanId: meta.targetPlanId,
    },
  };

  transitionCache.set(careerId, bundle);
  return bundle;
};
