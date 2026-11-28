/**
 * Componente de nodo personalizado de React Flow que representa una materia individual.
 * Diferencia visualmente Aprobada, Regular, Disponible para cursar y Bloqueada.
 */

import { memo, useMemo } from "react";
import { Handle, Position, type NodeProps } from "reactflow";
import {
  Check,
  BookOpen,
  Lock,
  MousePointerClick,
  Flame,
  ArrowRightCircle,
  ArrowLeft,
  ArrowRight,
} from "lucide-react";
import type { GraphCourse, CourseStatus } from "../../types";
import { getPeriodText } from "../../utils/courseUtils";
import { useGraphHighlight } from "../../context/GraphHighlightContext";

interface CourseNodeData {
  course: GraphCourse;
  status: CourseStatus;
  criticality: number;
  isAvailable?: boolean;
}

export interface YearHeaderNodeData {
  year: number;
  count: number;
}

export const YearHeaderNode = memo(
  ({ data }: NodeProps<YearHeaderNodeData>) => {
    return (
      <div className="w-72 py-2.5 px-4 rounded-xl bg-gradient-to-r from-slate-800 to-slate-700 dark:from-slate-800 dark:to-slate-900 text-white shadow-md border border-slate-600/50 flex items-center justify-between select-none pointer-events-none">
        <span className="text-sm font-extrabold tracking-widest uppercase">
          {data.year}º Año
        </span>
        <span className="text-[11px] font-medium bg-white/15 px-2 py-0.5 rounded-full text-slate-200">
          {data.count} {data.count === 1 ? "materia" : "materias"}
        </span>
      </div>
    );
  }
);

export const CourseNode = memo(({ data }: NodeProps<CourseNodeData>) => {
  const { course, status, criticality, isAvailable = false } = data;
  const { activeNodeId, selectedNodeId, prereqMap, unlockMap } =
    useGraphHighlight();

  const isSelected = selectedNodeId === course.id;
  const isActive = activeNodeId === course.id;
  const prereqType = activeNodeId ? prereqMap.get(course.id) : undefined;
  const unlockType = activeNodeId ? unlockMap.get(course.id) : undefined;
  const isRelated = isActive || !!prereqType || !!unlockType;
  const isDimmed = !!activeNodeId && !isRelated;

  const isElectiveSelection = course.isSelectedOption;
  const displayId = course.realId || course.id;
  const year = course.year;

  let borderColor = "border-gray-200 dark:border-gray-700";
  let bgColor = "bg-gray-50/95 dark:bg-gray-900/60";
  let shadowClass = "shadow-sm";
  let icon = <Lock size={17} className="text-gray-400 dark:text-gray-500" />;
  let textColor = "text-gray-500 dark:text-gray-400";

  const opacityClass = isDimmed
    ? "opacity-20 transition-opacity duration-150"
    : "opacity-100 transition-opacity duration-150";

  if (status === "approved") {
    borderColor =
      "border-green-500 ring-2 ring-green-100 dark:ring-green-900/30";
    bgColor = "bg-green-50 dark:bg-green-900/20";
    shadowClass = "shadow-md";
    icon = (
      <Check
        size={22}
        className="text-green-600 dark:text-green-400"
        strokeWidth={3}
      />
    );
    textColor = "text-green-900 dark:text-green-100";
  } else if (status === "regular") {
    borderColor = "border-blue-500 ring-2 ring-blue-100 dark:ring-blue-900/30";
    bgColor = "bg-blue-50 dark:bg-blue-900/20";
    shadowClass = "shadow-md";
    icon = <BookOpen size={20} className="text-blue-600 dark:text-blue-400" />;
    textColor = "text-blue-900 dark:text-blue-100";
  } else if (isAvailable) {
    borderColor = isElectiveSelection
      ? "border-indigo-400 dark:border-indigo-500"
      : "border-sky-400/90 dark:border-sky-500/80";
    bgColor = "bg-white dark:bg-gray-800";
    shadowClass = "shadow-md";
    icon = isElectiveSelection ? (
      <ArrowRightCircle size={19} className="text-indigo-500" />
    ) : (
      <BookOpen size={18} className="text-sky-500 dark:text-sky-400" />
    );
    textColor = "text-gray-800 dark:text-gray-100";
  }

  if (isActive) {
    shadowClass =
      "shadow-2xl ring-4 ring-blue-500 ring-offset-4 dark:ring-offset-gray-900 scale-105 z-50";
    bgColor = "bg-white dark:bg-gray-700";
    textColor = "text-gray-900 dark:text-white";
  } else if (prereqType) {
    shadowClass =
      "shadow-xl ring-4 ring-amber-400 dark:ring-amber-500 ring-offset-2 dark:ring-offset-gray-900 scale-[1.03] z-40";
    bgColor = "bg-amber-50/90 dark:bg-gray-800";
    textColor = "text-gray-900 dark:text-white";
  } else if (unlockType) {
    shadowClass =
      "shadow-xl ring-4 ring-emerald-400 dark:ring-emerald-500 ring-offset-2 dark:ring-offset-gray-900 scale-[1.03] z-40";
    bgColor = "bg-emerald-50/90 dark:bg-gray-800";
    textColor = "text-gray-900 dark:text-white";
  }

  const isCritical = criticality >= 3 && status !== "approved";
  const periodText = useMemo(
    () => getPeriodText(course.regimen),
    [course.regimen]
  );

  const relationBadge = useMemo(() => {
    if (prereqType) {
      const label =
        prereqType === "approved"
          ? "Pide Aprobada p/ Cursar"
          : prereqType === "final"
            ? "Pide Aprobada p/ Final"
            : "Pide Regular p/ Cursar";
      return (
        <div className="mb-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200 border border-amber-300 dark:border-amber-700">
          <ArrowLeft size={10} /> {label}
        </div>
      );
    }
    if (unlockType) {
      const label =
        unlockType === "approved"
          ? "Habilita Cursada (con Final)"
          : unlockType === "final"
            ? "Habilita Rendir Final"
            : "Habilita Cursada (con Regular)";
      return (
        <div className="mb-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700">
          {label} <ArrowRight size={10} />
        </div>
      );
    }
    return null;
  }, [prereqType, unlockType]);

  return (
    <div className={`relative group ${opacityClass}`}>
      <div
        className={`w-72 p-5 rounded-2xl border-2 ${borderColor} ${bgColor} ${shadowClass} transition-[transform,box-shadow,border-color] duration-150 cursor-pointer relative overflow-hidden`}
      >
        {isCritical && (
          <div
            className="absolute top-0 right-0 p-1.5 bg-orange-100 dark:bg-orange-900/30 rounded-bl-xl border-l border-b border-orange-200 dark:border-orange-700/50"
            title="Materia Crítica"
          >
            <Flame size={16} className="text-orange-500" fill="currentColor" />
          </div>
        )}

        {isElectiveSelection && !isCritical && (
          <div className="absolute top-0 right-0 px-2 py-0.5 bg-indigo-100 dark:bg-indigo-900/50 rounded-bl-lg text-[9px] font-bold text-indigo-600 dark:text-indigo-300 uppercase tracking-wider">
            Optativa
          </div>
        )}

        <Handle
          type="target"
          position={Position.Left}
          isConnectable={false}
          className="!w-2 !h-2 !opacity-0 pointer-events-none !border-0"
        />
        <Handle
          type="source"
          position={Position.Right}
          isConnectable={false}
          className="!w-2 !h-2 !opacity-0 pointer-events-none !border-0"
        />

        {relationBadge}

        <div className="flex justify-between items-start mb-3 pr-6">
          <span
            className={`text-xs font-mono font-bold tracking-widest px-2 py-1 rounded ${
              isElectiveSelection
                ? "bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300"
                : "bg-gray-200/80 dark:bg-gray-700/80 text-gray-600 dark:text-gray-300"
            }`}
          >
            {displayId}
          </span>
          {icon}
        </div>

        <h4 className={`text-lg font-extrabold leading-tight ${textColor}`}>
          {course.name}
        </h4>

        <div className="mt-3 border-t border-gray-200 dark:border-gray-700 pt-2">
          <div className="flex justify-between items-center text-xs font-medium text-gray-500 dark:text-gray-400">
            <span className="flex-shrink-0">{year || "?"}º Año</span>
            {periodText && (
              <span
                className="text-right truncate ml-3 max-w-[60%]"
                title={periodText}
              >
                {periodText}
              </span>
            )}
          </div>

          {isSelected && (
            <div className="mt-1.5 flex items-center justify-end gap-1 text-blue-500">
              <MousePointerClick size={12} />
              <span className="text-[10px] font-bold uppercase tracking-wide">
                Fijada
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
});
