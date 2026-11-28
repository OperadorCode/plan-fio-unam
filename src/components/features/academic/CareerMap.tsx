/**
 * Componente de visualización interactiva de rutas profesionales basado en React Flow.
 * Optimizado con GraphHighlightContext, aristas bajo demanda y barra de acción rápida para nodos fijados.
 */

import React, { useEffect, useState, memo, useMemo } from "react";
import { createPortal } from "react-dom";
import ReactFlow, {
  Background,
  Panel,
  ReactFlowProvider,
  useReactFlow,
} from "reactflow";
import { Check, Lock, X } from "lucide-react";

import "reactflow/dist/style.css";

import { useAppStore } from "../../../store/useAppStore";
import type { Course } from "../../../types";
import { useCareerGraph } from "../../../hooks/useCareerGraph";
import { useGraphInteraction } from "../../../hooks/useGraphInteraction";
import { usePlanCourses } from "../../../hooks/usePlanCourses";
import { getMissingPrerequisites } from "../../../utils/logic";
import { GraphHighlightProvider } from "../../../context/GraphHighlightContext";

import { CourseNode, YearHeaderNode } from "../../graph/CourseNode";
import { MapLegend } from "../../graph/MapLegend";
import { MapControls } from "../../graph/MapControls";
import { CareerMapErrorBoundary } from "./CareerMapErrorBoundary";

interface CareerMapProps {
  courses: Record<string, Course[]>;
}

const CareerMapContent: React.FC<CareerMapProps> = ({
  courses: initialCoursesData,
}) => {
  const careerId = useAppStore((state) => state.careerId);
  const activePlanId = useAppStore((state) => state.activePlanId);
  const courseStatus = useAppStore((state) => state.courseStatus);
  const updateStatus = useAppStore((state) => state.updateStatus);
  const { allCoursesById, currentPlan } = usePlanCourses();

  const nodeTypes = useMemo(
    () => ({
      courseNode: CourseNode,
      yearHeader: YearHeaderNode,
    }),
    []
  );

  const { nodes, edges, onNodesChange } =
    useCareerGraph(initialCoursesData);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const { fitView } = useReactFlow();

  const {
    hoveredNodeId,
    selectedNodeId,
    activeEdges,
    highlightContextValue,
    onNodeMouseEnter,
    onNodeMouseLeave,
    onNodeClick,
    onPaneClick,
    clearSelection,
    selectNodeById,
  } = useGraphInteraction(edges);

  useEffect(() => {
    clearSelection();
  }, [careerId, activePlanId, clearSelection]);

  useEffect(() => {
    const handleFocusCourse = (e: CustomEvent<{ courseId: string }>) => {
      const { courseId } = e.detail;
      selectNodeById(courseId);
      setTimeout(() => {
        fitView({
          nodes: [{ id: courseId }],
          padding: 0.45,
          duration: 400,
        });
      }, 40);
    };

    window.addEventListener(
      "focus-map-course",
      handleFocusCourse as EventListener
    );
    return () =>
      window.removeEventListener(
        "focus-map-course",
        handleFocusCourse as EventListener
      );
  }, [selectNodeById, fitView]);

  useEffect(() => {
    if (!isFullscreen) return;

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsFullscreen(false);
      }
    };

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isFullscreen]);

  useEffect(() => {
    if (nodes.length === 0) return;
    const timer = setTimeout(() => {
      fitView({ padding: 0.15, duration: 350 });
    }, 60);
    return () => clearTimeout(timer);
  }, [isFullscreen, careerId, activePlanId, fitView, nodes.length]);

  const selectedCourseInfo = useMemo(() => {
    if (!selectedNodeId) return null;
    const course = allCoursesById[selectedNodeId];
    if (!course) return null;

    const status = courseStatus[selectedNodeId];
    const missingCursada = getMissingPrerequisites(
      course,
      true,
      courseStatus,
      allCoursesById,
      currentPlan
    );
    const missingFinal = getMissingPrerequisites(
      course,
      false,
      courseStatus,
      allCoursesById,
      currentPlan
    );

    const canRegularize =
      missingCursada.regular.length === 0 &&
      missingCursada.approved.length === 0;
    const canApprove = canRegularize && missingFinal.approved.length === 0;

    return {
      course,
      status,
      canRegularize,
      canApprove,
      missingCursada,
      missingFinal,
    };
  }, [selectedNodeId, allCoursesById, courseStatus, currentPlan]);

  const containerClasses = isFullscreen
    ? "fixed inset-0 z-[9999] h-screen w-screen bg-gray-50 dark:bg-gray-900"
    : "h-full w-full bg-gray-50 dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden shadow-inner relative";

  const mapComponent = (
    <div className={containerClasses}>
      <GraphHighlightProvider value={highlightContextValue}>
        <ReactFlow
          nodes={nodes}
          edges={activeEdges}
          onNodesChange={onNodesChange}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.15 }}
          minZoom={0.12}
          maxZoom={1.5}
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable={false}
          onNodeMouseEnter={onNodeMouseEnter}
          onNodeMouseLeave={onNodeMouseLeave}
          onNodeClick={onNodeClick}
          onPaneClick={onPaneClick}
          proOptions={{ hideAttribution: true }}
          onlyRenderVisibleElements={true}
        >
          <Background gap={40} size={1} color="#e5e7eb" />

          <MapControls
            isFullscreen={isFullscreen}
            onToggleFullscreen={() => setIsFullscreen(!isFullscreen)}
          />

          <MapLegend
            hoveredNodeId={hoveredNodeId}
            selectedNodeId={selectedNodeId}
          />

          {selectedCourseInfo && (
            <Panel
              position="bottom-center"
              className="mb-4 mx-4 max-w-xl w-[calc(100vw-2rem)] sm:w-auto"
            >
              <div className="bg-white/95 dark:bg-gray-800/95 backdrop-blur-md shadow-xl border border-gray-200 dark:border-gray-700 rounded-2xl px-4 py-3 flex items-center justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300">
                      {selectedCourseInfo.course.id}
                    </span>
                    <span className="text-sm font-bold text-gray-900 dark:text-white truncate">
                      {selectedCourseInfo.course.name}
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5 truncate">
                    {!selectedCourseInfo.canRegularize
                      ? `Falta: ${[
                          ...selectedCourseInfo.missingCursada.regular,
                          ...selectedCourseInfo.missingCursada.approved,
                        ]
                          .slice(0, 2)
                          .join(", ")}`
                      : !selectedCourseInfo.canApprove
                        ? `Habilitada p/ cursar • Final pide: ${selectedCourseInfo.missingFinal.approved
                            .slice(0, 2)
                            .join(", ")}`
                        : "Habilitada para cursar y rendir final"}
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <button
                    onClick={() => {
                      const s = selectedCourseInfo.status;
                      if (s === "regular" || s === "approved") {
                        updateStatus(selectedCourseInfo.course.id, "pending");
                      } else if (selectedCourseInfo.canRegularize) {
                        updateStatus(selectedCourseInfo.course.id, "regular");
                      }
                    }}
                    disabled={
                      !selectedCourseInfo.canRegularize &&
                      selectedCourseInfo.status !== "regular" &&
                      selectedCourseInfo.status !== "approved"
                    }
                    title="Alternar Regular"
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                      selectedCourseInfo.status === "regular" ||
                      selectedCourseInfo.status === "approved"
                        ? "bg-blue-500 border-blue-600 text-white"
                        : selectedCourseInfo.canRegularize
                          ? "bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 hover:border-blue-400"
                          : "bg-gray-100 dark:bg-gray-900 border-gray-200 dark:border-gray-800 text-gray-300 cursor-not-allowed"
                    }`}
                  >
                    Regular
                  </button>

                  <button
                    onClick={() => {
                      const s = selectedCourseInfo.status;
                      if (s === "approved") {
                        updateStatus(selectedCourseInfo.course.id, "regular");
                      } else if (selectedCourseInfo.canApprove) {
                        updateStatus(selectedCourseInfo.course.id, "approved");
                      }
                    }}
                    disabled={
                      !selectedCourseInfo.canApprove &&
                      selectedCourseInfo.status !== "approved"
                    }
                    title="Alternar Aprobada"
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border flex items-center gap-1 transition-colors ${
                      selectedCourseInfo.status === "approved"
                        ? "bg-green-500 border-green-600 text-white"
                        : selectedCourseInfo.canApprove
                          ? "bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 hover:border-green-400"
                          : "bg-gray-100 dark:bg-gray-900 border-gray-200 dark:border-gray-800 text-gray-300 cursor-not-allowed"
                    }`}
                  >
                    {!selectedCourseInfo.canApprove &&
                    selectedCourseInfo.status !== "approved" ? (
                      <Lock size={12} />
                    ) : (
                      <Check size={14} strokeWidth={3} />
                    )}
                    Aprobada
                  </button>

                  <button
                    onClick={clearSelection}
                    title="Desfijar materia"
                    aria-label="Desfijar materia"
                    className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>
            </Panel>
          )}
        </ReactFlow>
      </GraphHighlightProvider>
    </div>
  );

  if (isFullscreen) {
    return createPortal(mapComponent, document.body);
  }

  return mapComponent;
};

const CareerMap: React.FC<CareerMapProps> = memo(({ courses }) => (
  <CareerMapErrorBoundary>
    <ReactFlowProvider>
      <CareerMapContent courses={courses} />
    </ReactFlowProvider>
  </CareerMapErrorBoundary>
));

export default CareerMap;
