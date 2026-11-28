import React, { useRef, useState } from "react";
import { BookOpen, ChevronDown, Check, ArrowRightLeft } from "lucide-react";
import { useAppStore } from "../../../store/useAppStore";
import {
  PLAN_METADATA,
  TRANSITION_METADATA,
  careersRegistry,
} from "../../../data/careers/metadata";

export const PlanSelector: React.FC = () => {
  const careerId = useAppStore((state) => state.careerId);
  const activePlanId = useAppStore((state) => state.activePlanId);
  const setActivePlan = useAppStore((state) => state.setActivePlan);

  const [isPlanOpen, setIsPlanOpen] = useState(false);
  const planRef = useRef<HTMLDivElement>(null);

  const transitionMeta = TRANSITION_METADATA[careerId];
  const currentCareer = careersRegistry[careerId];

  const availablePlansData = React.useMemo(() => {
    const availablePlanIds = currentCareer ? currentCareer.availablePlans : [];
    return availablePlanIds.map((id) => PLAN_METADATA[id]).filter(Boolean);
  }, [currentCareer]);

  const currentPlanDisplay = React.useMemo(() => {
    const activeMeta = PLAN_METADATA[activePlanId];
    if (activeMeta) return activeMeta.year.toString();
    if (availablePlansData.length > 0) {
      const defaultPlan =
        availablePlansData.find((p) => p.active) || availablePlansData[0];
      return defaultPlan?.year.toString() || "...";
    }
    return "...";
  }, [activePlanId, availablePlansData]);

  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (planRef.current && !planRef.current.contains(event.target as Node)) {
        setIsPlanOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={planRef}>
      <button
        onClick={() => setIsPlanOpen(!isPlanOpen)}
        aria-haspopup="true"
        aria-expanded={isPlanOpen}
        aria-label={`Seleccionar Plan (Actual: ${currentPlanDisplay})`}
        className={`
          flex items-center gap-1 sm:gap-1.5 px-2 py-1.5 rounded-md text-xs sm:text-sm transition-colors duration-200 group
          ${
            isPlanOpen
              ? "bg-white dark:bg-gray-700 shadow-sm"
              : "hover:bg-blue-50 dark:hover:bg-gray-700/50"
          }
        `}
      >
        <BookOpen
          size={15}
          className={`hidden sm:inline transition-colors ${
            isPlanOpen
              ? "text-blue-700 dark:text-blue-400"
              : "text-blue-600 dark:text-gray-400 group-hover:text-blue-800"
          }`}
        />
        <span className="font-bold text-blue-700 dark:text-gray-200 group-hover:text-blue-900 dark:group-hover:text-white tabular-nums">
          {currentPlanDisplay}
        </span>
        <ChevronDown
          size={13}
          className={`text-gray-400 opacity-80 transition-transform duration-200 ${
            isPlanOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {isPlanOpen && (
        <div className="absolute top-full right-0 sm:left-0 sm:right-auto mt-2 w-48 bg-white dark:bg-gray-800 rounded-xl shadow-xl border border-gray-200 dark:border-gray-700 overflow-hidden py-1 animate-fade-in z-50">
          <div className="px-3 py-2 text-[10px] uppercase font-bold text-gray-500 dark:text-gray-400 border-b border-gray-100 dark:border-gray-700 mb-1 bg-gray-50 dark:bg-gray-800/50">
            Planes de Estudio
          </div>
          {availablePlansData.map((plan) => {
            const isSelected = activePlanId === plan.id;
            return (
              <button
                key={plan.id}
                onClick={() => {
                  setActivePlan(plan.id);
                  setIsPlanOpen(false);
                }}
                className={`
                  w-full px-4 py-2.5 text-left text-sm flex items-center justify-between transition-colors
                  ${
                    isSelected
                      ? "bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 font-bold"
                      : "text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/50"
                  }
                `}
              >
                <span>Plan {plan.year}</span>
                {isSelected && <Check size={14} />}
              </button>
            );
          })}
          {transitionMeta && activePlanId !== transitionMeta.targetPlanId && (
            <div className="border-t border-gray-100 dark:border-gray-700 mt-1 pt-1">
              <button
                onClick={() => {
                  window.dispatchEvent(
                    new CustomEvent("navigate-to-tab", {
                      detail: { tabId: "transition" },
                    })
                  );
                  setIsPlanOpen(false);
                }}
                className="w-full px-4 py-2 text-left text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-colors flex items-center justify-between group"
              >
                <span>Actualizar a Nuevo Plan</span>
                <ArrowRightLeft
                  size={12}
                  className="group-hover:scale-110 transition-transform"
                />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
