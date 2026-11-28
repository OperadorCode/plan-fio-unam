/**
 * Componente interactivo para la gestión y organización de mesas de examen final.
 * Soporta turnos oficiales cargados y turnos personalizados creados localmente por el estudiante.
 */

import React, { useMemo, useState, useEffect, useRef } from "react";
import { useAppStore } from "../../../store/useAppStore";
import { examDates } from "../../../data/calendar/examDates";
import { usePlanContext } from "../../../context/PlanContext";
import { getMissingPrerequisites } from "../../../utils/logic";
import {
  CalendarCheck,
  GraduationCap,
  Clock,
  Plus,
  X,
  ChevronUp,
  Trash2,
  CalendarPlus,
} from "lucide-react";
import type { Course } from "../../../types";
import type { ExamDate } from "../../../schemas/calendarSchemas";

interface DisplayTurn extends ExamDate {
  isCustom?: boolean;
}

const getDaysDiff = (targetDateStr: string) => {
  const target = new Date(targetDateStr + "T00:00:00");
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const diffTime = target.getTime() - now.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

const formatDateRange = (startStr: string, endStr: string) => {
  const start = new Date(startStr + "T00:00:00");
  const end = new Date(endStr + "T00:00:00");

  const formatDate = (date: Date) => {
    const day = date.getDate().toString().padStart(2, "0");
    const month = date
      .toLocaleString("es-AR", { month: "short" })
      .replace(".", "")
      .toUpperCase();
    return `${day} ${month}`;
  };

  if (startStr === endStr) return formatDate(start);
  return `${formatDate(start)} al ${formatDate(end)}`;
};

const buildDisplayDatesShort = (startStr: string, endStr: string) => {
  const [, sm, sd] = startStr.split("-");
  const [, em, ed] = endStr.split("-");
  if (startStr === endStr) return `${sd}/${sm}`;
  return `${sd}/${sm} al ${ed}/${em}`;
};

const ExamPlanner: React.FC = () => {
  const {
    courseStatus,
    examPlan,
    addExamToPlan,
    removeExamFromPlan,
    selectedElectives,
    customExamTurns,
    addCustomExamTurn,
    removeCustomExamTurn,
  } = useAppStore();

  const { currentPlan } = usePlanContext();

  const [openSelectorTurnId, setOpenSelectorTurnId] = useState<string | null>(
    null
  );
  const [isAddTurnOpen, setIsAddTurnOpen] = useState(false);
  const [turnName, setTurnName] = useState("");
  const [turnStart, setTurnStart] = useState("");
  const [turnEnd, setTurnEnd] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const allCoursesById = useMemo(() => {
    if (!currentPlan) return {};
    const rawCourses = Object.values(currentPlan.coursesData).flat();
    return rawCourses.reduce(
      (acc, c) => {
        if (c.isElectiveSlot && selectedElectives[c.id]) {
          const opt = currentPlan.electivesData?.[c.electiveGroup!]?.find(
            (o) => o.id === selectedElectives[c.id]
          );
          if (opt) {
            acc[c.id] = { ...opt, id: c.id };
            return acc;
          }
        }
        acc[c.id] = c;
        return acc;
      },
      {} as Record<string, Course>
    );
  }, [currentPlan, selectedElectives]);

  const availableSubjects = useMemo(() => {
    return Object.values(allCoursesById)
      .filter((course) => {
        if (course.isElectiveSlot && !selectedElectives[course.id]) {
          return false;
        }
        const status = courseStatus[course.id];
        if (status === "approved") return false;

        const missing = getMissingPrerequisites(
          course,
          false,
          courseStatus,
          allCoursesById,
          currentPlan
        );
        if (missing.approved.length > 0) return false;

        return true;
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [allCoursesById, courseStatus, currentPlan, selectedElectives]);

  const { visibleTurns, officialExpired } = useMemo(() => {
    const officialFutureCount = examDates.filter(
      (t) => getDaysDiff(t.end) >= 0
    ).length;

    const merged: DisplayTurn[] = [
      ...examDates.map((t) => ({ ...t, isCustom: false })),
      ...customExamTurns.map((t) => ({ ...t, isCustom: true })),
    ].sort((a, b) => a.start.localeCompare(b.start));

    const past = merged.filter((t) => getDaysDiff(t.end) < 0 && !t.isCustom);
    const activeAndCustom = merged.filter(
      (t) => getDaysDiff(t.end) >= 0 || t.isCustom
    );
    const lastPast = past.length > 0 ? [past[past.length - 1]] : [];

    return {
      visibleTurns: [...lastPast, ...activeAndCustom],
      officialExpired: officialFutureCount === 0,
    };
  }, [customExamTurns]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (scrollContainerRef.current) {
        const firstFutureCard = scrollContainerRef.current.querySelector(
          '[data-future="true"]'
        ) as HTMLElement;
        if (firstFutureCard) {
          const scrollLeft =
            firstFutureCard.offsetLeft - scrollContainerRef.current.offsetLeft;

          scrollContainerRef.current.scrollTo({
            left: scrollLeft,
            behavior: "smooth",
          });
        }
      }
    }, 300);
    return () => clearTimeout(timer);
  }, []);

  const toggleSelector = (turnId: string) => {
    setOpenSelectorTurnId((prev) => (prev === turnId ? null : turnId));
  };

  const handleToggleSubject = (turnId: string, courseId: string) => {
    const currentTurnPlan = examPlan[turnId] || [];
    if (currentTurnPlan.includes(courseId)) {
      removeExamFromPlan(turnId, courseId);
    } else {
      addExamToPlan(turnId, courseId);
    }
  };

  const handleCreateTurn = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedName = turnName.trim();
    if (!trimmedName) {
      setFormError("Ingresá un nombre para la mesa (ej: 1º Turno Mayo).");
      return;
    }
    if (!turnStart) {
      setFormError("Seleccioná la fecha de inicio.");
      return;
    }
    const effectiveEnd = turnEnd || turnStart;
    if (effectiveEnd < turnStart) {
      setFormError("La fecha de fin no puede ser anterior al inicio.");
      return;
    }

    const newTurn: ExamDate = {
      id: `custom-${Date.now().toString(36)}`,
      name: trimmedName,
      start: turnStart,
      end: effectiveEnd,
      displayDates: buildDisplayDatesShort(turnStart, effectiveEnd),
    };

    addCustomExamTurn(newTurn);
    setTurnName("");
    setTurnStart("");
    setTurnEnd("");
    setIsAddTurnOpen(false);
  };

  return (
    <div className="space-y-4 animate-fade-in w-full">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-300 rounded-lg">
            <GraduationCap size={20} />
          </div>
          <div>
            <h3 className="font-bold text-gray-800 dark:text-white leading-none">
              Mesas de Examen
            </h3>
            <p className="text-[11px] text-gray-500 dark:text-gray-400 font-medium mt-1">
              {availableSubjects.length} materias habilitadas para rendir
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setIsAddTurnOpen((prev) => !prev);
            setFormError(null);
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-colors"
        >
          <CalendarPlus size={14} />
          <span>{isAddTurnOpen ? "Cancelar" : "Nueva Mesa Propia"}</span>
        </button>
      </div>

      {officialExpired && customExamTurns.length === 0 && !isAddTurnOpen && (
        <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-800 dark:text-amber-200">
          <span>
            El cronograma oficial precargado ya finalizó. Podés cargar tus propias fechas de mesas de examen según el calendario vigente del SIU Guaraní.
          </span>
          <button
            type="button"
            onClick={() => setIsAddTurnOpen(true)}
            className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold whitespace-nowrap self-start sm:self-auto"
          >
            Agregar Mesa
          </button>
        </div>
      )}

      {isAddTurnOpen && (
        <form
          onSubmit={handleCreateTurn}
          className="bg-gray-50 dark:bg-gray-900/60 border border-indigo-200 dark:border-indigo-800/60 rounded-xl p-4 space-y-3 animate-fade-in"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="custom-turn-name"
                className="block text-[11px] font-bold text-gray-600 dark:text-gray-300 mb-1"
              >
                Nombre del turno
              </label>
              <input
                id="custom-turn-name"
                type="text"
                maxLength={60}
                placeholder="Ej: 1º Turno Mayo 2027"
                value={turnName}
                onChange={(e) => setTurnName(e.target.value)}
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label
                htmlFor="custom-turn-start"
                className="block text-[11px] font-bold text-gray-600 dark:text-gray-300 mb-1"
              >
                Fecha inicio
              </label>
              <input
                id="custom-turn-start"
                type="date"
                value={turnStart}
                onChange={(e) => {
                  setTurnStart(e.target.value);
                  if (!turnEnd || turnEnd < e.target.value) {
                    setTurnEnd(e.target.value);
                  }
                }}
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label
                htmlFor="custom-turn-end"
                className="block text-[11px] font-bold text-gray-600 dark:text-gray-300 mb-1"
              >
                Fecha fin (opcional)
              </label>
              <input
                id="custom-turn-end"
                type="date"
                min={turnStart || undefined}
                value={turnEnd}
                onChange={(e) => setTurnEnd(e.target.value)}
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {formError && (
            <p className="text-xs text-red-600 dark:text-red-400 font-medium">
              {formError}
            </p>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsAddTurnOpen(false)}
              className="px-3 py-1.5 text-xs font-semibold text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
            >
              Cerrar
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm"
            >
              Guardar Mesa
            </button>
          </div>
        </form>
      )}

      {/* --- CARRUSEL / GRILLA --- */}
      <div
        ref={scrollContainerRef}
        className="
            flex gap-4 overflow-x-auto pb-4 px-1 
            snap-x snap-mandatory scroll-pl-1
            custom-scrollbar scroll-smooth
            min-h-[260px]
            lg:grid lg:grid-cols-3 xl:grid-cols-4 lg:overflow-visible lg:pb-0 lg:snap-none lg:min-h-0
        "
      >
        {visibleTurns.map((turn) => {
          const daysToStart = getDaysDiff(turn.start);
          const daysToEnd = getDaysDiff(turn.end);

          const isPast = daysToEnd < 0;
          const isCurrent = daysToStart <= 0 && daysToEnd >= 0;
          const isFuture = daysToStart > 0;

          const selectedCourseIds = examPlan[turn.id] || [];
          const isSelectorOpen = openSelectorTurnId === turn.id;

          let borderClass = "border-gray-200 dark:border-gray-700";
          let bgHeader = "bg-gray-50 dark:bg-gray-800";

          if (isCurrent) {
            borderClass =
              "border-blue-400 ring-1 ring-blue-400 dark:border-blue-500";
            bgHeader = "bg-blue-50 dark:bg-blue-900/20";
          } else if (isPast) {
            bgHeader = "bg-gray-100 dark:bg-gray-800 opacity-90";
          }

          return (
            <div
              key={turn.id}
              data-future={!isPast}
              className={`
                      w-[85vw] sm:w-[320px] md:w-[280px] lg:w-full
                      flex-shrink-0 snap-start lg:snap-align-none
                      bg-white dark:bg-gray-800 rounded-xl border shadow-sm transition-all duration-300
                      flex flex-col
                      ${borderClass} ${
                        isPast && !turn.isCustom ? "opacity-60 grayscale-[0.8]" : ""
                      }
                  `}
            >
              <div
                className={`p-3 border-b border-gray-100 dark:border-gray-700 rounded-t-xl ${bgHeader}`}
              >
                <div className="flex justify-between items-start gap-2 mb-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      className={`
                              text-[10px] uppercase font-bold px-2 py-0.5 rounded-full flex items-center gap-1
                              ${
                                isFuture
                                  ? "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300"
                                  : ""
                              }
                              ${
                                isCurrent
                                  ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300 animate-pulse"
                                  : ""
                              }
                              ${
                                isPast
                                  ? "bg-gray-200 text-gray-600 dark:bg-gray-700 dark:text-gray-400"
                                  : ""
                              }
                          `}
                    >
                      {isFuture && (
                        <>
                          <Clock size={10} /> {daysToStart} días
                        </>
                      )}
                      {isCurrent && (
                        <>
                          <CalendarCheck size={10} /> En Curso
                        </>
                      )}
                      {isPast && <>Finalizado</>}
                    </span>

                    {turn.isCustom && (
                      <span className="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300">
                        Propia
                      </span>
                    )}
                  </div>

                  {turn.isCustom && (
                    <button
                      type="button"
                      onClick={() => removeCustomExamTurn(turn.id)}
                      aria-label={`Eliminar mesa personalizada ${turn.name}`}
                      title="Eliminar mesa personalizada"
                      className="text-gray-400 hover:text-red-500 p-0.5 rounded transition-colors"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>

                <h4
                  className="font-bold text-gray-800 dark:text-white text-sm leading-tight mb-0.5 truncate"
                  title={turn.name}
                >
                  {turn.name}
                </h4>
                <p className="text-[10px] text-gray-500 dark:text-gray-400 font-mono">
                  {formatDateRange(turn.start, turn.end)}
                </p>
              </div>

              <div className="p-3 flex-grow flex flex-col gap-2 min-h-[150px] lg:min-h-[110px]">
                {selectedCourseIds.length > 0 ? (
                  <div className="space-y-1.5 max-h-[140px] overflow-y-auto custom-scrollbar pr-1">
                    {selectedCourseIds.map((id) => {
                      const course = allCoursesById[id];
                      if (!course) return null;
                      const hasRegularStatus = courseStatus[id] === "regular";
                      return (
                        <div
                          key={id}
                          className="group flex justify-between items-center bg-gray-50 dark:bg-gray-700/50 p-1.5 rounded border border-gray-100 dark:border-gray-700"
                        >
                          <div className="flex items-center gap-2 overflow-hidden">
                            <div
                              className={`w-1 h-6 rounded-full ${
                                hasRegularStatus
                                  ? "bg-blue-400"
                                  : "bg-orange-400"
                              } flex-shrink-0`}
                            ></div>
                            <div className="overflow-hidden">
                              <p
                                className="font-medium text-xs text-gray-700 dark:text-gray-200 truncate"
                                title={course.name}
                              >
                                {course.name}
                              </p>
                              <p className="text-[9px] text-gray-500 dark:text-gray-400 leading-none">
                                {hasRegularStatus ? "Regular" : "Libre"}
                              </p>
                            </div>
                          </div>
                          {(!isPast || turn.isCustom) && (
                            <button
                              type="button"
                              onClick={() => removeExamFromPlan(turn.id, id)}
                              className="text-gray-400 hover:text-red-500 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition-opacity p-0.5"
                              aria-label={`Quitar ${course.name} de la mesa`}
                            >
                              <X size={12} />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-gray-400 dark:text-gray-500 border-2 border-dashed border-gray-100 dark:border-gray-700/50 rounded-lg p-2">
                    <span className="text-[10px] text-center">
                      Sin inscripciones
                    </span>
                  </div>
                )}
              </div>

              {(!isPast || turn.isCustom) && (
                <div className="p-2 border-t border-gray-100 dark:border-gray-700 relative">
                  <button
                    type="button"
                    onClick={() => toggleSelector(turn.id)}
                    className={`
                                  w-full py-1.5 px-3 text-[10px] font-bold uppercase tracking-wide rounded-lg flex items-center justify-center gap-2 transition-all
                                  ${
                                    isSelectorOpen
                                      ? "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300"
                                      : "bg-blue-600 text-white hover:bg-blue-700 shadow-sm hover:shadow-md"
                                  }
                              `}
                  >
                    {isSelectorOpen ? (
                      <>
                        Cerrar <ChevronUp size={12} />
                      </>
                    ) : (
                      <>
                        Gestionar <Plus size={12} />
                      </>
                    )}
                  </button>

                  {isSelectorOpen && (
                    <div className="absolute bottom-full left-0 right-0 mb-2 mx-2 bg-white dark:bg-gray-800 rounded-xl shadow-xl border border-gray-200 dark:border-gray-600 z-20 animate-fade-in flex flex-col max-h-[220px]">
                      <div className="p-2 bg-gray-50 dark:bg-gray-700/50 border-b border-gray-100 dark:border-gray-600 rounded-t-xl flex justify-between items-center">
                        <span className="text-[10px] font-bold text-gray-600 dark:text-gray-300 uppercase">
                          Habilitadas
                        </span>
                        <button
                          type="button"
                          aria-label="Cerrar selector de materias"
                          onClick={() => toggleSelector(turn.id)}
                        >
                          <X size={14} className="text-gray-400" />
                        </button>
                      </div>
                      <div className="overflow-y-auto p-1 custom-scrollbar">
                        {availableSubjects.map((course) => {
                          const isSelected = selectedCourseIds.includes(
                            course.id
                          );
                          const hasRegularStatus =
                            courseStatus[course.id] === "regular";
                          return (
                            <button
                              type="button"
                              key={course.id}
                              onClick={() =>
                                handleToggleSubject(turn.id, course.id)
                              }
                              className={`
                                                      w-full text-left px-2 py-1.5 rounded-lg flex items-center justify-between text-xs transition-colors mb-1
                                                      ${
                                                        isSelected
                                                          ? "bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-200"
                                                          : "hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300"
                                                      }
                                                  `}
                            >
                              <span className="truncate pr-2 w-3/4">
                                {course.name}
                              </span>
                              <span
                                className={`flex-shrink-0 text-[9px] px-1 rounded border ${
                                  hasRegularStatus
                                    ? "border-blue-200 text-blue-600 bg-blue-50"
                                    : "border-orange-200 text-orange-600 bg-orange-50"
                                }`}
                              >
                                {hasRegularStatus ? "R" : "L"}
                              </span>
                            </button>
                          );
                        })}
                        {availableSubjects.length === 0 && (
                          <p className="p-3 text-center text-xs text-gray-500">
                            No hay materias habilitadas.
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}

        <div className="w-1 flex-shrink-0 lg:hidden"></div>
      </div>
    </div>
  );
};

export default ExamPlanner;
