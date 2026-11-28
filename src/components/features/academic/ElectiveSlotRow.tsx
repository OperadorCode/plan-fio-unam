/**
 * Componente para gestionar espacios de materias electivas alineado visualmente con CourseRow.
 */

import React, { useState } from "react";
import {
  ChevronDown,
  Check,
  BookOpen,
  Lock,
  Trash2,
  GraduationCap,
} from "lucide-react";
import { useAppStore } from "../../../store/useAppStore";
import { usePlanContext } from "../../../context/PlanContext";
import { getMissingPrerequisites } from "../../../utils/logic";
import type { Course } from "../../../types";

interface Props {
  slot: Course;
}

export const ElectiveSlotRow: React.FC<Props> = ({ slot }) => {
  const [isOpen, setIsOpen] = useState(false);
  const { selectedElectives, selectElective, courseStatus, updateStatus } =
    useAppStore();

  const { currentPlan } = usePlanContext();
  const options = currentPlan?.electivesData?.[slot.electiveGroup!] || [];

  const selectedOptionId = selectedElectives[slot.id];
  const activeOption = options.find((o) => o.id === selectedOptionId);
  const currentStatus = courseStatus[slot.id];

  const allCoursesById = (() => {
    if (!currentPlan) return {};
    const flat = Object.values(currentPlan.coursesData).flat();
    const electives = Object.values(currentPlan.electivesData || {}).flat();
    return [...flat, ...electives].reduce(
      (acc, c) => ({ ...acc, [c.id]: c }),
      {} as Record<string, Course>
    );
  })();

  const getMissing = (option: Course, forCursar: boolean) =>
    getMissingPrerequisites(
      option,
      forCursar,
      courseStatus,
      allCoursesById,
      currentPlan
    );

  const handleSelect = (optionId: string) => {
    selectElective(slot.id, optionId);
    setIsOpen(false);
  };

  const canRegularize = activeOption
    ? getMissing(activeOption, true).regular.length === 0 &&
      getMissing(activeOption, true).approved.length === 0
    : false;

  const canApprove =
    activeOption && canRegularize
      ? getMissing(activeOption, false).approved.length === 0
      : false;

  const slotMissing = getMissing(slot, true);
  const slotMissingList = [...slotMissing.regular, ...slotMissing.approved];
  const anyOptionAvailable = options.some((opt) => {
    const m = getMissing(opt, true);
    return m.regular.length === 0 && m.approved.length === 0;
  });
  const isSlotLocked =
    !activeOption && (slotMissingList.length > 0 || !anyOptionAvailable);

  const handleRegularChange = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (currentStatus === "regular" || currentStatus === "approved") {
      updateStatus(slot.id, "pending");
    } else if (canRegularize) {
      updateStatus(slot.id, "regular");
    } else {
      setIsOpen(true);
    }
  };

  const handleApprovedChange = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (currentStatus === "approved") {
      updateStatus(slot.id, "regular");
    } else if (canApprove) {
      updateStatus(slot.id, "approved");
    } else {
      setIsOpen(true);
    }
  };

  let rowClasses =
    "group relative flex flex-col transition-colors duration-200 border-l-4 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/50 ";

  if (currentStatus === "approved")
    rowClasses += "bg-green-50/40 dark:bg-green-900/10 border-l-green-500 ";
  else if (currentStatus === "regular")
    rowClasses += "bg-blue-50/20 dark:bg-blue-900/10 border-l-blue-400 ";
  else if ((activeOption && !canRegularize) || isSlotLocked)
    rowClasses += "bg-gray-50/60 dark:bg-gray-900/30 border-l-transparent ";
  else rowClasses += "bg-white dark:bg-gray-800 border-l-indigo-400 ";

  return (
    <div id={`course-${slot.id}`} className="transition-colors duration-200">
      <div className={rowClasses} onClick={() => setIsOpen(!isOpen)}>
        <div className="flex items-center justify-between p-3 gap-3">
          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            <div
              className={`
                w-9 h-9 flex items-center justify-center rounded-lg flex-shrink-0 transition-colors
                ${
                  currentStatus === "approved"
                    ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                    : currentStatus === "regular"
                      ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
                      : isSlotLocked || (activeOption && !canRegularize)
                        ? "bg-red-50 text-red-300 dark:bg-red-900/15 dark:text-red-400/60"
                        : "bg-indigo-50 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400"
                }
              `}
            >
              {currentStatus === "approved" ? (
                <GraduationCap size={18} />
              ) : isSlotLocked || (activeOption && !canRegularize) ? (
                <Lock size={17} />
              ) : (
                <BookOpen size={18} />
              )}
            </div>

            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <span
                  className={`font-semibold text-sm leading-tight ${
                    currentStatus === "approved"
                      ? "text-green-800 dark:text-green-300"
                      : isSlotLocked
                        ? "text-gray-500 dark:text-gray-400"
                        : "text-gray-800 dark:text-gray-100"
                  }`}
                >
                  {activeOption ? activeOption.name : slot.name}
                </span>

                <span
                  className={`text-[9px] uppercase font-bold px-1.5 py-0.5 rounded border ${
                    activeOption
                      ? "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-900/40 dark:text-indigo-300 dark:border-indigo-700"
                      : isSlotLocked
                        ? "bg-gray-100 text-gray-500 border-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:border-gray-700"
                        : "bg-indigo-50 text-indigo-600 border-indigo-200 dark:bg-indigo-900/30 dark:text-indigo-300 dark:border-indigo-700"
                  }`}
                >
                  {activeOption
                    ? "Optativa"
                    : isSlotLocked
                      ? "Bloqueada"
                      : "Elegir materia"}
                </span>
              </div>

              <div className="text-[10px] text-gray-500 dark:text-gray-400 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                {activeOption ? (
                  <>
                    <span className="font-mono">{activeOption.id}</span>
                    <span className="opacity-40">•</span>
                    <span>
                      {activeOption.hours !== "-"
                        ? `${activeOption.hours}hs`
                        : activeOption.regimen}
                    </span>
                    {!canRegularize && (
                      <>
                        <span className="opacity-40">•</span>
                        <span className="text-red-500 dark:text-red-400 font-medium">
                          Requisitos pendientes
                        </span>
                      </>
                    )}
                  </>
                ) : isSlotLocked ? (
                  <span
                    className="text-gray-500 dark:text-gray-400"
                    title={slotMissingList.join(", ")}
                  >
                    {slotMissingList.length > 0
                      ? slotMissingList[0].replace("Bloque global: ", "Pide ")
                      : "Requiere correlativas previas"}
                  </span>
                ) : (
                  <span className="text-indigo-600 dark:text-indigo-400 font-medium">
                    Tocá para elegir una asignatura del catálogo
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 flex-shrink-0">
            {activeOption && (
              <div
                className="flex items-center gap-2 sm:gap-2.5"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={handleRegularChange}
                  aria-disabled={
                    !canRegularize &&
                    currentStatus !== "regular" &&
                    currentStatus !== "approved"
                  }
                  title={
                    !canRegularize
                      ? "Faltan correlativas de cursada"
                      : "Regularizar"
                  }
                  className={`
                    flex items-center justify-center w-10 h-10 sm:w-9 sm:h-9 rounded-lg border transition-all duration-200
                    ${
                      currentStatus === "regular" ||
                      currentStatus === "approved"
                        ? "bg-blue-500 border-blue-600 text-white shadow-sm hover:bg-blue-600"
                        : canRegularize
                          ? "bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:border-blue-400 hover:text-blue-600"
                          : "bg-gray-100/80 dark:bg-gray-900/60 border-gray-200/80 dark:border-gray-800 text-gray-300 dark:text-gray-600 cursor-not-allowed"
                    }
                  `}
                >
                  {!canRegularize &&
                  currentStatus !== "regular" &&
                  currentStatus !== "approved" ? (
                    <Lock size={14} />
                  ) : (
                    <span className="text-xs font-bold">R</span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleApprovedChange}
                  aria-disabled={!canApprove && currentStatus !== "approved"}
                  title={
                    !canApprove ? "Faltan finales anteriores" : "Aprobar Final"
                  }
                  className={`
                    flex items-center justify-center w-10 h-10 sm:w-9 sm:h-9 rounded-lg border transition-all duration-200
                    ${
                      currentStatus === "approved"
                        ? "bg-green-500 border-green-600 text-white shadow-sm hover:bg-green-600"
                        : canApprove
                          ? "bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:border-green-400 hover:text-green-600"
                          : "bg-gray-100/80 dark:bg-gray-900/60 border-gray-200/80 dark:border-gray-800 text-gray-300 dark:text-gray-600 cursor-not-allowed"
                    }
                  `}
                >
                  {!canApprove && currentStatus !== "approved" ? (
                    <Lock size={14} />
                  ) : (
                    <Check size={18} strokeWidth={3} />
                  )}
                </button>
              </div>
            )}

            <div
              className={`text-gray-400 p-1 transition-transform duration-200 ${
                isOpen ? "rotate-180" : ""
              }`}
            >
              <ChevronDown size={18} />
            </div>
          </div>
        </div>
      </div>

      {isOpen && (
        <div className="overflow-hidden bg-gray-50/70 dark:bg-gray-900/40 border-t border-gray-100 dark:border-gray-800 animate-fade-in">
          <div className="p-3 sm:pl-14 space-y-2">
            <div className="flex items-center justify-between mb-1 px-1">
              <p className="text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Catálogo de Optativas
              </p>
              {selectedOptionId && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSelect("");
                  }}
                  className="text-xs text-red-600 dark:text-red-400 hover:underline flex items-center gap-1"
                >
                  <Trash2 size={12} /> Quitar selección
                </button>
              )}
            </div>

            {options.map((opt) => {
              const missing = getMissing(opt, true);
              const isAvailable =
                missing.regular.length === 0 && missing.approved.length === 0;
              const isSelected = opt.id === selectedOptionId;
              const isSelectedInOtherSlot = Object.keys(
                selectedElectives
              ).some((key) => {
                if (key === slot.id) return false;
                const otherSlot = Object.values(
                  currentPlan?.coursesData || {}
                )
                  .flat()
                  .find((c) => c.id === key);
                return (
                  otherSlot?.electiveGroup === slot.electiveGroup &&
                  selectedElectives[key] === opt.id
                );
              });

              const isDisabled = isSelectedInOtherSlot;

              return (
                <button
                  type="button"
                  key={opt.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!isDisabled && isAvailable) handleSelect(opt.id);
                  }}
                  disabled={isSelected || isDisabled || !isAvailable}
                  className={`
                    w-full text-left p-3 rounded-xl border text-sm flex flex-col gap-1 transition-colors
                    ${
                      isSelected
                        ? "bg-indigo-50/90 dark:bg-indigo-900/30 border-indigo-400 dark:border-indigo-600 ring-1 ring-indigo-400"
                        : isDisabled
                          ? "bg-gray-100 dark:bg-gray-900 border-gray-200 dark:border-gray-800 opacity-60 cursor-not-allowed"
                          : isAvailable
                            ? "bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:border-indigo-300 dark:hover:border-indigo-500"
                            : "bg-white/60 dark:bg-gray-800/50 border-gray-200/70 dark:border-gray-800 opacity-75 cursor-not-allowed"
                    }
                  `}
                >
                  <div className="flex justify-between items-center gap-2 w-full">
                    <span
                      className={`font-semibold text-xs sm:text-sm ${
                        isSelected
                          ? "text-indigo-900 dark:text-indigo-200"
                          : "text-gray-800 dark:text-gray-200"
                      }`}
                    >
                      {opt.name}
                    </span>

                    <div className="flex-shrink-0">
                      {isSelected ? (
                        <span className="text-indigo-700 dark:text-indigo-300 font-bold text-[11px] flex items-center gap-1 bg-indigo-100/80 dark:bg-indigo-900/50 px-2 py-0.5 rounded-md">
                          <Check size={12} /> Elegida
                        </span>
                      ) : isDisabled ? (
                        <span className="text-gray-500 dark:text-gray-400 text-[11px] flex items-center gap-1">
                          <Lock size={12} /> En otro espacio
                        </span>
                      ) : isAvailable ? (
                        <span className="text-green-700 dark:text-green-400 text-[11px] font-medium flex items-center gap-1 bg-green-50 dark:bg-green-900/30 px-2 py-0.5 rounded-md border border-green-200 dark:border-green-800">
                          <BookOpen size={12} /> Disponible
                        </span>
                      ) : (
                        <span className="text-red-500 dark:text-red-400 text-[11px] flex items-center gap-1">
                          <Lock size={12} /> Bloqueada
                        </span>
                      )}
                    </div>
                  </div>

                  {!isAvailable && !isSelected && !isDisabled && (
                    <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                      <span className="font-semibold text-red-600 dark:text-red-400 mr-1">
                        Falta:
                      </span>
                      {[...missing.regular, ...missing.approved]
                        .slice(0, 3)
                        .join(", ")}
                      {[...missing.regular, ...missing.approved].length > 3 &&
                        "..."}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default ElectiveSlotRow;
