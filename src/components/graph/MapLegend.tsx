import React from "react";
import { Panel } from "reactflow";
import { Flame, ArrowLeft, ArrowRight, Lock } from "lucide-react";

interface MapLegendProps {
  hoveredNodeId: string | null;
  selectedNodeId: string | null;
}

export const MapLegend: React.FC<MapLegendProps> = ({
  hoveredNodeId,
  selectedNodeId,
}) => {
  return (
    <Panel
      position="top-right"
      className="flex flex-col gap-2 m-2.5 sm:m-4 items-end"
    >
      <div className="bg-white/95 dark:bg-gray-800/95 backdrop-blur shadow-sm border border-gray-200 dark:border-gray-700 rounded-full px-3 sm:px-4 py-1.5 sm:py-2 flex flex-wrap justify-end gap-2.5 sm:gap-4 text-[11px] sm:text-xs font-medium text-gray-600 dark:text-gray-300 pointer-events-none">
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-green-500"></div>{" "}
          <span>Aprobada</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-blue-500"></div>{" "}
          <span>Regular</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-white dark:bg-gray-800 border-2 border-sky-400"></div>{" "}
          <span>Disponible</span>
        </div>
        <div className="flex items-center gap-1">
          <Lock size={11} className="text-gray-400" />
          <span>Bloqueada</span>
        </div>
        <div className="hidden sm:flex items-center gap-1">
          <Flame size={12} className="text-orange-500" /> <span>Crítica</span>
        </div>
      </div>

      {(hoveredNodeId || selectedNodeId) && (
        <div className="bg-white/95 dark:bg-gray-800/95 backdrop-blur shadow-md border border-gray-200 dark:border-gray-700 rounded-xl px-3.5 py-2.5 flex flex-col gap-1.5 text-[11px] sm:text-xs font-medium text-gray-600 dark:text-gray-300 pointer-events-none animate-fade-in">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200 text-[10px] font-bold border border-amber-300 dark:border-amber-700">
              <ArrowLeft size={10} /> Naranja
            </span>
            <span>Correlativa que pide</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200 text-[10px] font-bold border border-emerald-300 dark:border-emerald-700">
              Verde <ArrowRight size={10} />
            </span>
            <span>Materia que habilita</span>
          </div>
          <div className="border-t border-gray-100 dark:border-gray-700 my-0.5"></div>
          <div className="flex items-center gap-2">
            <div className="w-6 h-0.5 border-t-2 border-blue-500 border-dashed"></div>
            <span>Cursada Regular</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-6 h-0.5 bg-green-500"></div>
            <span>Final para Cursar</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-6 h-0.5 border-t-2 border-purple-500 border-dotted"></div>
            <span>Final para Rendir Final</span>
          </div>
        </div>
      )}
    </Panel>
  );
};
