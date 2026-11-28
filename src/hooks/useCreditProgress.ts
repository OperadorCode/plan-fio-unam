import { useMemo, useState } from "react";
import type { CreditSystemData } from "../types/creditSystem";
import type { Course } from "../types";
import { calculateBUIProgress } from "../utils/titleValidation";

export const useCreditProgress = (
  creditData: CreditSystemData,
  approvedCodes: string[] = [],
  intermediateTitleName: string = "Título Intermedio",
  intermediateTitleFlag: keyof Course = "isTULOC",
  buiCourseCodes?: string[]
) => {
  const { bloques_conocimiento, plan_de_estudios } = creditData;

  const [selectedBlock, setSelectedBlock] = useState<string | null>(null);
  const [currentTitleIndex, setCurrentTitleIndex] = useState(0);

  const blockProgress = useMemo(() => {
    const stats: Record<string, { approvedCredits: number }> = {};
    let totalApproved = 0;

    let bachelorCredits = 0;
    let bachelorTotalCredits = 0;
    let allBuiApproved = true;
    let hasExplicitBuiList = Boolean(buiCourseCodes && buiCourseCodes.length > 0);

    const buiSet = new Set(buiCourseCodes || []);
    const approvedSet = new Set(approvedCodes);

    let intermediateCredits = 0;
    let intermediateTotalCredits = 0;

    bloques_conocimiento.forEach((b) => {
      stats[b.sigla] = { approvedCredits: 0 };
      if (!hasExplicitBuiList && (b.sigla === "CB" || b.sigla === "TB")) {
        bachelorTotalCredits += b.creditos_totales_bloque;
      }
    });

    plan_de_estudios.forEach((year) => {
      year.asignaturas.forEach((subject) => {
        const isSubjectBui = hasExplicitBuiList
          ? buiSet.has(subject.codigo)
          : subject.isBUI === true;

        if (!hasExplicitBuiList && subject.isBUI === true) {
          hasExplicitBuiList = true;
        }

        if (isSubjectBui) {
          bachelorTotalCredits += subject.CRE;
          if (!approvedSet.has(subject.codigo)) {
            allBuiApproved = false;
          }
        }

        if (subject[intermediateTitleFlag]) {
          intermediateTotalCredits += subject.CRE;
        }

        if (approvedSet.has(subject.codigo)) {
          if (stats[subject.bloque]) {
            const credits = subject.CRE;
            stats[subject.bloque].approvedCredits += credits;
            totalApproved += credits;
            if (!hasExplicitBuiList && (subject.bloque === "CB" || subject.bloque === "TB")) {
              bachelorCredits += credits;
            }
          }

          if (isSubjectBui) {
            bachelorCredits += subject.CRE;
          }

          if (subject[intermediateTitleFlag]) {
            intermediateCredits += subject.CRE;
          }
        }
      });
    });

    const fallbackTotal = bachelorTotalCredits > 0 ? bachelorTotalCredits : 136;
    const buiProgress = calculateBUIProgress(bachelorCredits, fallbackTotal);
    const isBachelorReady = hasExplicitBuiList
      ? allBuiApproved && bachelorTotalCredits > 0
      : buiProgress.isReady;

    const isIntermediateReady =
      intermediateCredits >= intermediateTotalCredits &&
      intermediateTotalCredits > 0;

    return {
      stats,
      totalApproved,
      bachelorCredits,
      bachelorTotalCredits: fallbackTotal,
      isBachelorReady,
      intermediateCredits,
      intermediateTotalCredits,
      isIntermediateReady,
    };
  }, [
    approvedCodes,
    bloques_conocimiento,
    plan_de_estudios,
    intermediateTitleFlag,
    buiCourseCodes,
  ]);

  const titles = useMemo(
    () => [
      {
        name: "Bachiller Universitario en Ingeniería",
        subtitle: "Progreso Ciclo Básico (BUI)",
        current: blockProgress.bachelorCredits,
        total: blockProgress.bachelorTotalCredits,
        isReady: blockProgress.isBachelorReady,
        requirements:
          "Requiere aprobar todas las asignaturas obligatorias del trayecto BUI (1º año y 2º año 1º cuatrimestre).",
      },
      {
        name: intermediateTitleName,
        subtitle: "Progreso Título Intermedio",
        current: blockProgress.intermediateCredits,
        total: blockProgress.intermediateTotalCredits,
        isReady: blockProgress.isIntermediateReady,
        requirements:
          "Requiere aprobar todas las asignaturas específicas del título.",
      },
    ],
    [blockProgress, intermediateTitleName]
  );

  const nextTitle = () => {
    setCurrentTitleIndex((prev) => (prev + 1) % titles.length);
  };

  const prevTitle = () => {
    setCurrentTitleIndex((prev) => (prev - 1 + titles.length) % titles.length);
  };

  const handleBlockSelect = (sigla: string) => {
    if (selectedBlock === sigla) {
      setSelectedBlock(null);
    } else {
      setSelectedBlock(sigla);
    }
  };

  return {
    blockProgress,
    titles,
    currentTitleIndex,
    currentTitle: titles[currentTitleIndex],
    nextTitle,
    prevTitle,
    selectedBlock,
    handleBlockSelect,
    setSelectedBlock,
  };
};
