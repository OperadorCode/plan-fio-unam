import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { type Edge, MarkerType, type Node } from "reactflow";
import type {
  GraphHighlightContextValue,
  RelationEdgeType,
} from "../context/GraphHighlightContext";

export const useGraphInteraction = (allEdges: Edge[]) => {
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  const activeNodeId = selectedNodeId || hoveredNodeId;

  const { prereqMap, unlockMap, activeEdges } = useMemo(() => {
    const pMap = new Map<string, RelationEdgeType>();
    const uMap = new Map<string, RelationEdgeType>();
    const visibleEdges: Edge[] = [];

    if (!activeNodeId) {
      return { prereqMap: pMap, unlockMap: uMap, activeEdges: visibleEdges };
    }

    const priority: Record<RelationEdgeType, number> = {
      approved: 3,
      regular: 2,
      final: 1,
    };

    allEdges.forEach((edge) => {
      const edgeType: RelationEdgeType = edge.data?.type || "regular";
      const isIncoming = edge.target === activeNodeId;
      const isOutgoing = edge.source === activeNodeId;

      if (!isIncoming && !isOutgoing) return;

      if (isIncoming) {
        const prev = pMap.get(edge.source);
        if (!prev || priority[edgeType] > priority[prev]) {
          pMap.set(edge.source, edgeType);
        }
      }

      if (isOutgoing) {
        const prev = uMap.get(edge.target);
        if (!prev || priority[edgeType] > priority[prev]) {
          uMap.set(edge.target, edgeType);
        }
      }

      const strokeColor =
        edgeType === "approved"
          ? "#22c55e"
          : edgeType === "final"
            ? "#a855f7"
            : "#3b82f6";
      const strokeDasharray =
        edgeType === "approved"
          ? "0"
          : edgeType === "final"
            ? "3 5"
            : "6 5";

      visibleEdges.push({
        ...edge,
        animated: true,
        zIndex: 25,
        style: {
          stroke: strokeColor,
          strokeWidth: 3,
          opacity: 1,
          strokeDasharray,
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: strokeColor,
        },
      });
    });

    return { prereqMap: pMap, unlockMap: uMap, activeEdges: visibleEdges };
  }, [activeNodeId, allEdges]);

  const highlightContextValue = useMemo<GraphHighlightContextValue>(
    () => ({
      activeNodeId,
      selectedNodeId,
      prereqMap,
      unlockMap,
    }),
    [activeNodeId, selectedNodeId, prereqMap, unlockMap]
  );

  const hoverTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    };
  }, []);

  const onNodeMouseEnter = useCallback(
    (_: React.MouseEvent, node: Node) => {
      if (node.type !== "courseNode" || selectedNodeId) return;

      if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);

      hoverTimeoutRef.current = setTimeout(() => {
        setHoveredNodeId(node.id);
      }, 25);
    },
    [selectedNodeId]
  );

  const onNodeMouseLeave = useCallback(() => {
    if (selectedNodeId) return;

    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);

    hoverTimeoutRef.current = setTimeout(() => {
      setHoveredNodeId(null);
    }, 25);
  }, [selectedNodeId]);

  const onNodeClick = useCallback((_: React.MouseEvent, node: Node) => {
    if (node.type !== "courseNode") return;
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);

    setSelectedNodeId((prev) => {
      if (prev === node.id) {
        setHoveredNodeId(node.id);
        return null;
      }
      return node.id;
    });
  }, []);

  const onPaneClick = useCallback(() => {
    setSelectedNodeId(null);
    setHoveredNodeId(null);
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedNodeId(null);
    setHoveredNodeId(null);
  }, []);

  const selectNodeById = useCallback((nodeId: string) => {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    setHoveredNodeId(null);
    setSelectedNodeId(nodeId);
  }, []);

  return {
    hoveredNodeId,
    selectedNodeId,
    activeNodeId,
    activeEdges,
    highlightContextValue,
    onNodeMouseEnter,
    onNodeMouseLeave,
    onNodeClick,
    onPaneClick,
    clearSelection,
    selectNodeById,
  };
};
