import type { CareersRegistry, Course } from "../../types";

export interface PlanMetadataItem {
  id: string;
  careerId: string;
  name: string;
  year: number;
  active: boolean;
}

export interface TransitionMetadataItem {
  targetPlanId: string;
  originPlanId: string;
  sourcePlanYear: number;
  intermediateTitle: string;
  intermediateTitleFlag: keyof Course;
}

export const DEFAULT_PLAN_BY_CAREER: Record<string, string> = {
  computacion: "computacion-2018",
  civil: "civil-2025",
  electromecanica: "electromecanica-2025",
  electronica: "electronica-2025",
  industrial: "industrial-2025",
  mecatronica: "mecatronica-2020",
  higiene: "licenciatura-2012",
};

export const PLAN_METADATA: Record<string, PlanMetadataItem> = {
  "computacion-2018": {
    id: "computacion-2018",
    careerId: "computacion",
    name: "Ingeniería en Computación",
    year: 2018,
    active: true,
  },
  "civil-2025": {
    id: "civil-2025",
    careerId: "civil",
    name: "Ingeniería Civil (Plan 2025)",
    year: 2025,
    active: true,
  },
  "civil-2013": {
    id: "civil-2013",
    careerId: "civil",
    name: "Ingeniería Civil (Plan 2013)",
    year: 2013,
    active: false,
  },
  "electromecanica-2025": {
    id: "electromecanica-2025",
    careerId: "electromecanica",
    name: "Ingeniería Electromecánica (Plan 2025)",
    year: 2025,
    active: true,
  },
  "electromecanica-2013": {
    id: "electromecanica-2013",
    careerId: "electromecanica",
    name: "Ingeniería Electromecánica (Plan 2013)",
    year: 2013,
    active: false,
  },
  "electronica-2025": {
    id: "electronica-2025",
    careerId: "electronica",
    name: "Ingeniería Electrónica (Plan 2025)",
    year: 2025,
    active: true,
  },
  "electronica-2013": {
    id: "electronica-2013",
    careerId: "electronica",
    name: "Ingeniería Electrónica (Plan 2013)",
    year: 2013,
    active: false,
  },
  "industrial-2025": {
    id: "industrial-2025",
    careerId: "industrial",
    name: "Ingeniería Industrial (Plan 2025)",
    year: 2025,
    active: true,
  },
  "industrial-2013": {
    id: "industrial-2013",
    careerId: "industrial",
    name: "Ingeniería Industrial (Plan 2013)",
    year: 2013,
    active: false,
  },
  "mecatronica-2020": {
    id: "mecatronica-2020",
    careerId: "mecatronica",
    name: "Ingeniería Mecatrónica",
    year: 2020,
    active: true,
  },
  "licenciatura-2012": {
    id: "licenciatura-2012",
    careerId: "higiene",
    name: "Lic. en Higiene y Seguridad (Plan 2012)",
    year: 2012,
    active: true,
  },
};

export const TRANSITION_METADATA: Record<string, TransitionMetadataItem> = {
  civil: {
    targetPlanId: "civil-2025",
    originPlanId: "civil-2013",
    sourcePlanYear: 2013,
    intermediateTitle:
      "Técnico/a Universitario/a en Laboratorio de Obras Civiles",
    intermediateTitleFlag: "isTULOC",
  },
  electromecanica: {
    targetPlanId: "electromecanica-2025",
    originPlanId: "electromecanica-2013",
    sourcePlanYear: 2013,
    intermediateTitle: "Técnico Universitario en Electrotecnia y Metrología",
    intermediateTitleFlag: "isTUEM",
  },
  electronica: {
    targetPlanId: "electronica-2025",
    originPlanId: "electronica-2013",
    sourcePlanYear: 2013,
    intermediateTitle:
      "Técnico Universitario en Electrónica de Automatización",
    intermediateTitleFlag: "isTUEA",
  },
  industrial: {
    targetPlanId: "industrial-2025",
    originPlanId: "industrial-2013",
    sourcePlanYear: 2013,
    intermediateTitle:
      "Técnico Universitario en Gestión de Procesos de Producción",
    intermediateTitleFlag: "isTUGPP",
  },
};

export const careersRegistry: CareersRegistry = {
  computacion: {
    id: "computacion",
    name: "Ingeniería en Computación",
    color: "cyan",
    icon: "Laptop",
    availablePlans: ["computacion-2018"],
    enabled: true,
  },
  civil: {
    id: "civil",
    name: "Ingeniería Civil",
    color: "blue",
    icon: "HardHat",
    availablePlans: ["civil-2025", "civil-2013"],
    enabled: true,
  },
  electromecanica: {
    id: "electromecanica",
    name: "Ingeniería Electromecánica",
    color: "orange",
    icon: "Zap",
    availablePlans: ["electromecanica-2025", "electromecanica-2013"],
    enabled: true,
  },
  electronica: {
    id: "electronica",
    name: "Ingeniería Electrónica",
    color: "indigo",
    icon: "Cpu",
    availablePlans: ["electronica-2025", "electronica-2013"],
    enabled: true,
  },
  industrial: {
    id: "industrial",
    name: "Ingeniería Industrial",
    color: "green",
    icon: "Factory",
    availablePlans: ["industrial-2025", "industrial-2013"],
    enabled: true,
  },
  mecatronica: {
    id: "mecatronica",
    name: "Ingeniería Mecatrónica",
    color: "rose",
    icon: "Bot",
    availablePlans: ["mecatronica-2020"],
    enabled: true,
  },
  higiene: {
    id: "higiene",
    name: "Lic. en Higiene y Seguridad",
    color: "yellow",
    icon: "ShieldCheck",
    availablePlans: ["licenciatura-2012"],
    enabled: true,
  },
};
