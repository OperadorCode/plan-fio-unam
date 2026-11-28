/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext } from "react";

export type RelationEdgeType = "regular" | "approved" | "final";

export interface GraphHighlightContextValue {
  activeNodeId: string | null;
  selectedNodeId: string | null;
  prereqMap: ReadonlyMap<string, RelationEdgeType>;
  unlockMap: ReadonlyMap<string, RelationEdgeType>;
}

const defaultHighlightContext: GraphHighlightContextValue = {
  activeNodeId: null,
  selectedNodeId: null,
  prereqMap: new Map(),
  unlockMap: new Map(),
};

export const GraphHighlightContext = createContext<GraphHighlightContextValue>(
  defaultHighlightContext
);

export const useGraphHighlight = () => useContext(GraphHighlightContext);

export const GraphHighlightProvider: React.FC<{
  value: GraphHighlightContextValue;
  children: React.ReactNode;
}> = ({ value, children }) => (
  <GraphHighlightContext.Provider value={value}>
    {children}
  </GraphHighlightContext.Provider>
);
