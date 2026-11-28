import React, { memo } from "react";
import type { TransitionData } from "../../hooks/useTransitionData";
import { IntroStep } from "./steps/IntroStep";
import { StructureStep } from "./steps/StructureStep";
import { MigrationStep } from "./steps/MigrationStep";

interface StepContentProps {
  transitionData: TransitionData | null;
  simulation: ReturnType<
    typeof import("../../utils/transitionAnalysis").simulateMigration
  > | null;
  isAlreadyMigrated: boolean;
  performMigration: () => void;
  onLater: () => void;
  isMigrating: boolean;
}

const TransitionStepContent: React.FC<StepContentProps> = memo(
  ({
    transitionData,
    simulation,
    isAlreadyMigrated,
    performMigration,
    onLater,
    isMigrating,
  }) => {
    if (!transitionData) return null;

    return (
      <div className="flex flex-col gap-16 md:gap-24 animate-fade-in pb-12">
        {/* Sección 1: Introducción */}
        <section id="transicion-intro" className="scroll-mt-24">
          <IntroStep intermediateTitle={transitionData.intermediateTitle} />
        </section>

        {/* Sección 2: Estructura del Nuevo Plan */}
        <section id="transicion-estructura" className="scroll-mt-24">
          <div className="mb-6 flex items-center gap-3">
            <div className="w-2 h-8 bg-purple-500 rounded-r-full hidden md:block" />
            <div>
              <h2 className="text-3xl font-extrabold text-gray-900 dark:text-white">
                Estructura del Nuevo Plan
              </h2>
              <p className="text-gray-500 dark:text-gray-400 mt-1 text-lg">
                Conocé los requisitos y el sistema de créditos.
              </p>
            </div>
          </div>
          <StructureStep
            creditsData={transitionData.creditsData}
            approvedCodes={simulation?.courses2025Approved || []}
            regularCodes={simulation?.courses2025Regular || []}
            intermediateTitleName={transitionData.intermediateTitle}
            intermediateTitleFlag={transitionData.intermediateTitleFlag}
            buiCourseCodes={Object.values(transitionData.targetPlan.coursesData)
              .flat()
              .filter((c) => c.isBUI === true)
              .map((c) => c.id)}
          />
        </section>

        {/* Sección 3: Confirmación Final */}
        {simulation && (
          <section id="transicion-confirmacion" className="scroll-mt-24">
            <div className="mb-6 flex items-center gap-3">
              <div className="w-2 h-8 bg-indigo-500 rounded-r-full hidden md:block" />
              <div>
                <h2 className="text-3xl font-extrabold text-gray-900 dark:text-white">
                  Confirmación Final
                </h2>
                <p className="text-gray-500 dark:text-gray-400 mt-1 text-lg">
                  Revisá tu progreso y completá la migración al nuevo plan.
                </p>
              </div>
            </div>
            <MigrationStep
              isAlreadyMigrated={isAlreadyMigrated}
              simulation={simulation}
              onMigrate={performMigration}
              onLater={onLater}
              isMigrating={isMigrating}
              targetPlanName={transitionData.targetPlan.name}
            />
          </section>
        )}
      </div>
    );
  }
);

TransitionStepContent.displayName = "TransitionStepContent";

export default TransitionStepContent;
