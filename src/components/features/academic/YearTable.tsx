import React, { useMemo, useState, lazy, Suspense } from "react";
import { ChevronDown, CheckCheck, Lock } from "lucide-react";
import { useAppStore } from "../../../store/useAppStore";
import { usePlanCourses } from "../../../hooks/usePlanCourses";
import {
  getGlobalBlockMissing,
  getMissingPrerequisites,
} from "../../../utils/logic";
import CourseRow from "./CourseRow";
import type { Course } from "../../../types";

const ElectiveSlotRow = lazy(() => import("./ElectiveSlotRow"));

export type CourseFilterMode = "all" | "available" | "regular" | "approved";

interface YearTableProps {
  year: string;
  courses: Course[];
  filterMode?: CourseFilterMode;
}

const YearTable: React.FC<YearTableProps> = React.memo(
  ({ year, courses, filterMode = "all" }) => {
    const courseStatus = useAppStore((state) => state.courseStatus);
    const approveYearCourses = useAppStore((state) => state.approveYearCourses);
    const { allCoursesById, currentPlan } = usePlanCourses();

    const [isCollapsed, setIsCollapsed] = useState(false);

    const stats = useMemo(() => {
      let approved = 0;
      let regular = 0;

      courses.forEach((c) => {
        if (courseStatus[c.id] === "approved") approved++;
        else if (courseStatus[c.id] === "regular") regular++;
      });

      return { approved, regular, total: courses.length };
    }, [courses, courseStatus]);

    const yearBlockNote = useMemo(() => {
      if (!currentPlan || courses.length === 0) return null;
      const nonSlotCourses = courses.filter((c) => !c.isElectiveSlot);
      if (nonSlotCourses.length === 0) return null;

      const firstMissing = getGlobalBlockMissing(
        nonSlotCourses[0],
        courseStatus,
        currentPlan
      );
      if (firstMissing.length === 0) return null;

      const allBlockedByGlobal = nonSlotCourses.every(
        (c) =>
          getGlobalBlockMissing(c, courseStatus, currentPlan).length > 0 &&
          courseStatus[c.id] !== "approved" &&
          courseStatus[c.id] !== "regular"
      );

      return allBlockedByGlobal
        ? firstMissing[0].replace("Bloque global: ", "Requiere ")
        : null;
    }, [courses, courseStatus, currentPlan]);

    const filteredCourses = useMemo(() => {
      if (filterMode === "all") return courses;

      return courses.filter((c) => {
        const st = courseStatus[c.id];
        if (filterMode === "approved") return st === "approved";
        if (filterMode === "regular") return st === "regular";
        if (filterMode === "available") {
          if (st === "approved" || st === "regular") return false;
          const m = getMissingPrerequisites(
            c,
            true,
            courseStatus,
            allCoursesById,
            currentPlan
          );
          return m.regular.length === 0 && m.approved.length === 0;
        }
        return true;
      });
    }, [courses, filterMode, courseStatus, allCoursesById, currentPlan]);

    const canApproveAnyInYear = useMemo(() => {
      return courses.some((c) => {
        if (c.isElectiveSlot) return false;
        if (courseStatus[c.id] === "approved") return false;
        const mCursar = getMissingPrerequisites(
          c,
          true,
          courseStatus,
          allCoursesById,
          currentPlan
        );
        const mFinal = getMissingPrerequisites(
          c,
          false,
          courseStatus,
          allCoursesById,
          currentPlan
        );
        return (
          mCursar.regular.length === 0 &&
          mCursar.approved.length === 0 &&
          mFinal.approved.length === 0
        );
      });
    }, [courses, courseStatus, allCoursesById, currentPlan]);

    if (filterMode !== "all" && filteredCourses.length === 0) {
      return null;
    }

    const progressPercentage =
      Math.round((stats.approved / stats.total) * 100) || 0;

    const formatYear = (y: string) => {
      if (y === "0") return "Materias Extracurriculares";
      if (!isNaN(Number(y))) return `${y}º Año`;
      return y;
    };

    const handleApproveAllYear = (e: React.MouseEvent) => {
      e.stopPropagation();
      const nonSlotIds = courses
        .filter((c) => !c.isElectiveSlot)
        .map((c) => c.id);
      approveYearCourses(nonSlotIds, currentPlan || undefined);
    };

    return (
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden animate-fade-in">
        {/* --- HEADER DEL BLOQUE --- */}
        <div
          onClick={() => setIsCollapsed((prev) => !prev)}
          className="bg-gray-50/90 dark:bg-gray-900/50 px-4 py-3 border-b border-gray-200 dark:border-gray-700 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 cursor-pointer select-none hover:bg-gray-100/70 dark:hover:bg-gray-900/80 transition-colors"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`
                w-9 h-9 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center font-bold text-base sm:text-lg shadow-sm flex-shrink-0
                ${
                  progressPercentage === 100
                    ? "bg-green-500 text-white"
                    : "bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-600"
                }
              `}
            >
              {year}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-bold text-gray-800 dark:text-white text-base sm:text-lg leading-none">
                  {formatYear(year)}
                </h3>
                {yearBlockNote && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-red-50 text-red-700 dark:bg-red-900/25 dark:text-red-300 border border-red-200/70 dark:border-red-800/50">
                    <Lock size={10} />
                    {yearBlockNote}
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                {stats.approved} de {stats.total} aprobadas
                {stats.regular > 0 && ` • ${stats.regular} regulares`}
              </p>
            </div>
          </div>

          <div className="w-full sm:w-auto flex items-center justify-between sm:justify-end gap-3">
            {canApproveAnyInYear && stats.approved < stats.total && (
              <button
                type="button"
                onClick={handleApproveAllYear}
                title="Marcar como aprobadas las materias habilitadas de este año"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-gray-600 dark:text-gray-300 bg-white dark:bg-gray-800 hover:text-green-700 dark:hover:text-green-400 border border-gray-200 dark:border-gray-700 hover:border-green-300 dark:hover:border-green-700 transition-colors shadow-sm"
              >
                <CheckCheck size={13} />
                <span>Aprobar habilitadas</span>
              </button>
            )}

            <div className="w-28 sm:w-36 flex flex-col gap-1">
              <div className="flex justify-between text-[10px] font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                <span>Avance</span>
                <span className="tabular-nums">{progressPercentage}%</span>
              </div>
              <div className="h-1.5 w-full bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-blue-500 to-blue-400 transition-all duration-500 ease-out"
                  style={{ width: `${progressPercentage}%` }}
                ></div>
                {stats.regular > 0 && progressPercentage < 100 && (
                  <div
                    className="h-full bg-blue-300/60 -mt-1.5 transition-all duration-500"
                    style={{
                      width: `${(stats.regular / stats.total) * 100}%`,
                      marginLeft: `${progressPercentage}%`,
                    }}
                  ></div>
                )}
              </div>
            </div>

            <ChevronDown
              size={18}
              className={`text-gray-400 transition-transform duration-200 flex-shrink-0 ${
                isCollapsed ? "-rotate-90" : "rotate-0"
              }`}
            />
          </div>
        </div>

        {!isCollapsed && (
          <div className="divide-y divide-gray-100 dark:divide-gray-700">
            {filteredCourses.map((course) =>
              course.isElectiveSlot ? (
                <Suspense
                  key={course.id}
                  fallback={
                    <div className="p-4 text-xs text-gray-500">
                      Cargando espacio optativo...
                    </div>
                  }
                >
                  <ElectiveSlotRow slot={course} />
                </Suspense>
              ) : (
                <CourseRow key={course.id} course={course} />
              )
            )}
          </div>
        )}
      </div>
    );
  }
);

export default YearTable;
