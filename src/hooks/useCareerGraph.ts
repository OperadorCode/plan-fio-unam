/**
 * Hook personalizado para la gestión integral del grafo de la carrera utilizando React Flow.
 *
 * Optimizado para máximo rendimiento:
 * - Genera cabeceras de columna por año (yearHeader).
 * - Incluye correlativas de cursada (regular y aprobada) y de examen final (final).
 * - Evita re-renderizados masivos separando las aristas base del estado de interacción.
 */

import { useMemo, useEffect } from "react";
import {
  useNodesState,
  MarkerType,
  type Node,
  type Edge,
} from "reactflow";
import { useAppStore } from "../store/useAppStore";
import { getCachedStudyPlan } from "../data/careers/planLoader";
import type { Course, GraphCourse } from "../types";
import {
  calculateCriticality,
  getMissingPrerequisites,
} from "../utils/logic";
import { getRegimenOrderValue } from "../utils/courseUtils";

export const useCareerGraph = (
  initialCoursesData: Record<string, Course[]>
) => {
  const careerId = useAppStore((state) => state.careerId);
  const activePlanId = useAppStore((state) => state.activePlanId);
  const courseStatus = useAppStore((state) => state.courseStatus);
  const selectedElectives = useAppStore((state) => state.selectedElectives);
  const [nodes, setNodes, onNodesChange] = useNodesState([]);

  const effectiveCoursesData = useMemo(() => {
    const plan = getCachedStudyPlan(activePlanId, careerId);

    if (!initialCoursesData) return {};
    if (!plan) return initialCoursesData;

    const newMap: Record<string, GraphCourse[]> = {};

    Object.entries(initialCoursesData).forEach(([year, courses]) => {
      newMap[year] = courses.map((c) => {
        const courseYear = parseInt(year, 10) || 0;

        if (c.isElectiveSlot && selectedElectives[c.id]) {
          const group = plan.electivesData?.[c.electiveGroup!];
          const selectedOption = group?.find(
            (o) => o.id === selectedElectives[c.id]
          );

          if (selectedOption) {
            return {
              ...selectedOption,
              id: c.id,
              realId: selectedOption.id,
              name: selectedOption.name,
              year: courseYear,
              isSelectedOption: true,
              isElectiveSlot: true,
            } as GraphCourse;
          }
        }
        return { ...c, year: courseYear } as GraphCourse;
      });
    });

    return newMap;
  }, [initialCoursesData, selectedElectives, careerId, activePlanId]);

  const baseGraph = useMemo(() => {
    if (!effectiveCoursesData) return { nodes: [], edges: [] };

    const COLUMN_WIDTH = 430;
    const ROW_HEIGHT = 205;
    const START_X = 50;

    const columns: Record<number, GraphCourse[]> = {};
    const allCourses: GraphCourse[] = [];

    Object.entries(effectiveCoursesData).forEach(([yearKey, yearCourses]) => {
      const year = parseInt(yearKey, 10);
      const validYear = isNaN(year) ? 6 : year;

      if (!columns[validYear]) columns[validYear] = [];
      columns[validYear].push(...yearCourses);

      allCourses.push(...yearCourses);
    });

    const newNodes: Node[] = [];
    const sortedYears = Object.keys(columns)
      .map(Number)
      .sort((a, b) => a - b);

    sortedYears.forEach((year) => {
      const courses = columns[year];
      const colX = START_X + (year - 1) * COLUMN_WIDTH;

      newNodes.push({
        id: `year-header-${year}`,
        type: "yearHeader",
        position: { x: colX, y: -35 },
        zIndex: 5,
        data: {
          year,
          count: courses.length,
        },
        draggable: false,
        connectable: false,
        selectable: false,
      });

      courses.sort((a, b) => {
        return (
          getRegimenOrderValue(a.regimen) - getRegimenOrderValue(b.regimen)
        );
      });

      courses.forEach((course, idx) => {
        const x = colX;
        const y = idx * ROW_HEIGHT + 45;
        const criticality = calculateCriticality(course.id, allCourses);

        newNodes.push({
          id: course.id,
          type: "courseNode",
          position: { x, y },
          zIndex: 10,
          data: {
            course,
            criticality,
            status: "pending",
          },
          draggable: false,
          connectable: false,
          selectable: false,
        });
      });
    });

    const newEdges: Edge[] = [];
    const courseNodeIds = new Set(allCourses.map((c) => c.id));

    allCourses.forEach((course) => {
      const approvedToCourseSet = new Set(course.requiredApprovedToCourse || []);
      const regularToCourseSet = new Set(course.requiredRegularToCourse || []);

      course.requiredRegularToCourse?.forEach((pid) => {
        if (pid !== "ALL" && courseNodeIds.has(pid)) {
          newEdges.push({
            id: `${pid}-${course.id}-reg`,
            source: pid,
            target: course.id,
            type: "default",
            data: { type: "regular" },
            focusable: false,
            markerEnd: { type: MarkerType.ArrowClosed },
          });
        }
      });

      course.requiredApprovedToCourse?.forEach((pid) => {
        if (pid !== "ALL" && courseNodeIds.has(pid)) {
          newEdges.push({
            id: `${pid}-${course.id}-aprob`,
            source: pid,
            target: course.id,
            type: "default",
            data: { type: "approved" },
            focusable: false,
            markerEnd: { type: MarkerType.ArrowClosed },
          });
        }
      });

      course.requiredApprovedToFinal?.forEach((pid) => {
        if (
          pid !== "ALL" &&
          courseNodeIds.has(pid) &&
          !approvedToCourseSet.has(pid) &&
          !regularToCourseSet.has(pid)
        ) {
          newEdges.push({
            id: `${pid}-${course.id}-final`,
            source: pid,
            target: course.id,
            type: "default",
            data: { type: "final" },
            focusable: false,
            markerEnd: { type: MarkerType.ArrowClosed },
          });
        }
      });
    });

    return { nodes: newNodes, edges: newEdges };
  }, [effectiveCoursesData]);

  useEffect(() => {
    if (baseGraph.nodes.length === 0) return;

    const plan = getCachedStudyPlan(activePlanId, careerId) || null;
    const byId: Record<string, Course> = {};
    baseGraph.nodes.forEach((n) => {
      if (n.type === "courseNode" && n.data?.course) {
        byId[n.id] = n.data.course;
      }
    });

    setNodes(
      baseGraph.nodes.map((baseNode) => {
        if (baseNode.type !== "courseNode") return baseNode;
        const st = courseStatus[baseNode.id] || "pending";
        let isAvailable = st === "approved" || st === "regular";
        if (!isAvailable && baseNode.data?.course) {
          const m = getMissingPrerequisites(
            baseNode.data.course,
            true,
            courseStatus,
            byId,
            plan
          );
          isAvailable = m.regular.length === 0 && m.approved.length === 0;
        }
        return {
          ...baseNode,
          data: {
            ...baseNode.data,
            status: st,
            isAvailable,
          },
        };
      })
    );
  }, [baseGraph.nodes, courseStatus, activePlanId, careerId, setNodes]);

  return {
    nodes,
    edges: baseGraph.edges,
    setNodes,
    onNodesChange,
    effectiveCoursesData,
  };
};
