/**
 * Punto de entrada completo para tests e integraciones estáticas de planes de estudio.
 * Los componentes de UI utilizan `metadata.ts` y `planLoader.ts` para code-splitting bajo demanda.
 */

import type { PlansDB, StudyPlan } from "../../types";
import { computacion2018 } from "./computacion/plan2018";
import { civil2013 } from "./civil/plan2013";
import { civil2025 } from "./civil/plan2025";
import { electromecanica2013 } from "./electromecanica/plan2013";
import { electromecanica2025 } from "./electromecanica/plan2025";
import { electronica2013 } from "./electronica/plan2013";
import { electronica2025 } from "./electronica/plan2025";
import { industrial2013 } from "./industrial/plan2013";
import { industrial2025 } from "./industrial/plan2025";
import { mecatronica2020 } from "./mecatronica/plan2020";
import { higiene2012 } from "./higiene_seguridad/plan2012";
import { primeStudyPlanCache } from "./planLoader";

export { careersRegistry, DEFAULT_PLAN_BY_CAREER, PLAN_METADATA, TRANSITION_METADATA } from "./metadata";

export const careerPlans: Record<string, StudyPlan> = {
  computacion: computacion2018,
  civil: civil2025,
  electromecanica: electromecanica2025,
  electronica: electronica2025,
  industrial: industrial2025,
  mecatronica: mecatronica2020,
  higiene: higiene2012,
};

export const allPlans: PlansDB = {
  [computacion2018.id]: computacion2018,
  [civil2013.id]: civil2013,
  [civil2025.id]: civil2025,
  [electromecanica2013.id]: electromecanica2013,
  [electromecanica2025.id]: electromecanica2025,
  [electronica2013.id]: electronica2013,
  [electronica2025.id]: electronica2025,
  [industrial2013.id]: industrial2013,
  [industrial2025.id]: industrial2025,
  [mecatronica2020.id]: mecatronica2020,
  [higiene2012.id]: higiene2012,
};

primeStudyPlanCache(allPlans);

export const getPlanForCareer = (careerId: string): StudyPlan | undefined => {
  return careerPlans[careerId];
};
