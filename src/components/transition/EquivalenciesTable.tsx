import React, { useMemo } from "react";
import { Search, X } from "lucide-react";
import { useEquivalenciesFilter } from "../../hooks/useEquivalenciesFilter";
import { EquivalenceRow } from "./equivalencies/EquivalenceRow";
import type {
    OriginCourseMeta,
    TargetCourseMeta,
} from "../../hooks/useCareerMetadata";
import type { EquivalenceRule } from "../../types";

interface EquivalenceTableProps {
    originCourseMeta: Record<string, OriginCourseMeta>;
    targetCourseMeta: Record<string, TargetCourseMeta>;
    approvedCourses: string[];
    regularCourses: string[];
    equivalencies: EquivalenceRule[];
}

const sortYearKeys = ([a]: [string, EquivalenceRule[]], [b]: [string, EquivalenceRule[]]) => {
    const numA = Number(a);
    const numB = Number(b);
    if (!Number.isNaN(numA) && !Number.isNaN(numB)) return numA - numB;
    if (!Number.isNaN(numA)) return -1;
    if (!Number.isNaN(numB)) return 1;
    return a.localeCompare(b);
};

export const EquivalenciesTable: React.FC<EquivalenceTableProps> = ({
    originCourseMeta,
    targetCourseMeta,
    approvedCourses,
    regularCourses,
    equivalencies,
}) => {
    const { searchTerm, setSearchTerm, groupedEquivalencies } =
        useEquivalenciesFilter({
            originCourseMeta,
            targetCourseMeta,
            equivalencies,
        });

    const summary = useMemo(() => {
        let completed = 0;
        let inProgress = 0;

        for (const eq of equivalencies) {
            if (eq.sourceIds.length === 0) continue;
            const allApp = eq.sourceIds.every((id) => approvedCourses.includes(id));
            if (allApp) {
                completed++;
            } else if (
                eq.sourceIds.some(
                    (id) => approvedCourses.includes(id) || regularCourses.includes(id)
                )
            ) {
                inProgress++;
            }
        }

        return { total: equivalencies.length, completed, inProgress };
    }, [equivalencies, approvedCourses, regularCourses]);

    const sortedGroups = useMemo(
        () => Object.entries(groupedEquivalencies).sort(sortYearKeys),
        [groupedEquivalencies]
    );

    return (
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden flex flex-col select-none">
            <div className="p-4 sm:p-5 bg-white dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-xl group">
                    <Search
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-blue-500 transition-colors"
                        size={18}
                    />
                    <input
                        type="text"
                        placeholder="Buscar materia por nombre o código..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-11 pr-9 py-2.5 text-sm bg-gray-50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-4 focus:ring-blue-500/10 focus:border-blue-400 dark:focus:border-blue-500 outline-none transition-all placeholder-gray-400/80 font-medium text-gray-700 dark:text-gray-200"
                    />
                    {searchTerm && (
                        <button
                            type="button"
                            onClick={() => setSearchTerm("")}
                            aria-label="Limpiar búsqueda"
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-0.5 rounded-md"
                        >
                            <X size={15} />
                        </button>
                    )}
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                    <span className="px-2.5 py-1 rounded-lg bg-green-50 dark:bg-green-900/25 text-green-700 dark:text-green-300 border border-green-200/70 dark:border-green-800/50">
                        Cumplidas: {summary.completed}/{summary.total}
                    </span>
                    {summary.inProgress > 0 && (
                        <span className="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-900/25 text-blue-700 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800/50">
                            En curso: {summary.inProgress}
                        </span>
                    )}
                </div>
            </div>

            <div className="w-full relative">
                <div className="md:hidden p-4">
                    {sortedGroups.map(([year, eqs]) => (
                        <div key={year} className="mb-4 last:mb-0">
                            <div className="py-2 mb-2 border-b border-gray-100 dark:border-gray-700/60">
                                <span className="text-[11px] font-extrabold text-gray-500 dark:text-gray-400 uppercase tracking-widest">
                                    {year === "Otros" ? "Otros reconocimientos" : `${year}º Año (Plan de Origen)`}
                                </span>
                            </div>
                            {eqs.map((eq: EquivalenceRule, index: number) => (
                                <EquivalenceRow
                                    key={`${eq.targetId}-${index}`}
                                    eq={eq}
                                    originCourseMeta={originCourseMeta}
                                    approvedCourses={approvedCourses}
                                    regularCourses={regularCourses}
                                />
                            ))}
                        </div>
                    ))}
                </div>
                <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left text-sm border-collapse min-w-[600px]">
                        <thead className="bg-gray-100 dark:bg-gray-900 text-gray-600 dark:text-gray-300 uppercase text-[11px] font-bold tracking-wider border-b border-gray-200 dark:border-gray-700">
                            <tr>
                                <th className="px-3 sm:px-6 py-3 min-w-[200px]">
                                    Plan de Origen
                                </th>
                                <th className="px-2 py-3 text-center min-w-[80px]">
                                    Tipo
                                </th>
                                <th className="px-3 sm:px-6 py-3 min-w-[200px]">
                                    Plan 2025 (Destino)
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-gray-700/50">
                            {sortedGroups.map(([year, eqs]) => (
                                <React.Fragment key={year}>
                                    <tr className="bg-gray-50/90 dark:bg-gray-800/90">
                                        <td
                                            colSpan={3}
                                            className="px-6 py-2 text-[10px] font-extrabold text-gray-500 dark:text-gray-400 uppercase tracking-widest border-y border-gray-100 dark:border-gray-700/50"
                                        >
                                            {year === "Otros" ? "Otros reconocimientos" : `${year}º Año (Plan de Origen)`}
                                        </td>
                                    </tr>

                                    {eqs.map((eq: EquivalenceRule, index: number) => (
                                        <EquivalenceRow
                                            key={`${eq.targetId}-${index}`}
                                            eq={eq}
                                            originCourseMeta={originCourseMeta}
                                            approvedCourses={approvedCourses}
                                            regularCourses={regularCourses}
                                        />
                                    ))}
                                </React.Fragment>
                            ))}
                        </tbody>
                    </table>
                </div>

                {sortedGroups.length === 0 && (
                    <div className="p-12 text-center text-gray-500 dark:text-gray-400">
                        <p className="text-base font-medium">
                            No se encontraron materias con ese nombre o código.
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
};
