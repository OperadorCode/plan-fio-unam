import { useState, useMemo, useCallback } from "react";
import { useAppStore } from "../store/useAppStore";
import { simulateMigration } from "../utils/transitionAnalysis";
import { useTransitionData } from "./useTransitionData";

export const useMigrationLogic = () => {
  const { courseStatus, migrateToPlan, activePlanId } = useAppStore();
  const { data: transitionData, hasTransition, loading } = useTransitionData(true);
  const [isMigrating, setIsMigrating] = useState(false);

  const approvedCourses = useMemo(
    () =>
      Object.entries(courseStatus)
        .filter(([, status]) => status === "approved")
        .map(([id]) => id),
    [courseStatus]
  );

  const regularCourses = useMemo(
    () =>
      Object.entries(courseStatus)
        .filter(([, status]) => status === "regular")
        .map(([id]) => id),
    [courseStatus]
  );

  const simulation = useMemo(() => {
    if (!transitionData) return null;
    return simulateMigration(
      approvedCourses,
      regularCourses,
      transitionData.equivalencies,
      transitionData.targetPlan,
      transitionData.intermediateTitleFlag
    );
  }, [approvedCourses, regularCourses, transitionData]);

  const isAlreadyMigrated =
    transitionData?.config.targetPlanId === activePlanId;

  const performMigration = useCallback(() => {
    if (!transitionData || !simulation || isMigrating) return;

    setIsMigrating(true);
    migrateToPlan(
      transitionData.config.targetPlanId,
      simulation.courses2025Approved,
      simulation.courses2025Regular,
      transitionData.targetPlan
    );
    setIsMigrating(false);
  }, [transitionData, simulation, migrateToPlan, isMigrating]);

  return {
    isMigrating,
    loading,
    transitionData,
    hasTransition,
    approvedCourses,
    regularCourses,
    simulation,
    isAlreadyMigrated,
    performMigration,
  };
};
