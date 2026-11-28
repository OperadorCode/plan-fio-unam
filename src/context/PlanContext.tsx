import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useAppStore } from "../store/useAppStore";
import {
  getCachedStudyPlan,
  loadStudyPlan,
} from "../data/careers/planLoader";
import type { StudyPlan, Course } from "../types";

interface PlanContextType {
  currentPlan: StudyPlan | null;
  allCourses: Course[];
  loading: boolean;
  error: string | null;
  validationWarnings: string[];
}

const PlanContext = createContext<PlanContextType | undefined>(undefined);

export const PlanProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const activePlanId = useAppStore((state) => state.activePlanId);
  const careerId = useAppStore((state) => state.careerId);

  const [loadedPlan, setLoadedPlan] = useState<StudyPlan | null>(() =>
    getCachedStudyPlan(activePlanId, careerId) || null
  );
  const [loading, setLoading] = useState<boolean>(
    () => !getCachedStudyPlan(activePlanId, careerId)
  );
  const [error, setError] = useState<string | null>(null);
  const [validationWarnings, setValidationWarnings] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;
    const immediate = getCachedStudyPlan(activePlanId, careerId);
    if (immediate && immediate.id === activePlanId) {
      setLoadedPlan(immediate);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    loadStudyPlan(activePlanId, careerId)
      .then((plan) => {
        if (cancelled) return;
        if (!plan) {
          setError(
            `No se pudo cargar el plan de estudios para "${careerId}". Seleccioná otra carrera.`
          );
          setLoadedPlan(null);
        } else {
          setLoadedPlan(plan);
        }
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setError(
          `Error al cargar el plan de estudios para "${careerId}". Verificá tu conexión o recargá la página.`
        );
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activePlanId, careerId]);

  useEffect(() => {
    if (!loadedPlan || !import.meta.env.DEV) {
      setValidationWarnings([]);
      return;
    }

    let cancelled = false;
    import("../schemas/careerSchemas").then(({ StudyPlanSchema }) => {
      if (cancelled) return;
      const validation = StudyPlanSchema.safeParse(loadedPlan);
      if (!validation.success) {
        const warnings = validation.error.issues.map(
          (issue) => `[${issue.path.join(".")}]: ${issue.message}`
        );
        console.warn("[PlanContext] Validation warnings:", warnings);
        setValidationWarnings(warnings);
      } else {
        setValidationWarnings([]);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [loadedPlan]);

  const allCourses = useMemo(() => {
    if (!loadedPlan) return [];
    return Object.values(loadedPlan.coursesData).flat();
  }, [loadedPlan]);

  const value = useMemo(
    () => ({
      currentPlan: loadedPlan,
      allCourses,
      loading,
      error,
      validationWarnings,
    }),
    [loadedPlan, allCourses, loading, error, validationWarnings]
  );

  return <PlanContext.Provider value={value}>{children}</PlanContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export const usePlanContext = () => {
  const context = useContext(PlanContext);
  if (context === undefined) {
    throw new Error("usePlanContext must be used within a PlanProvider");
  }
  return context;
};
