/**
 * Componente de controles de navegación para el grafo.
 * Proporciona las herramientas estándar de React Flow (zoom, centrar vista) y un botón
 * personalizado para alternar el modo de pantalla completa.
 */

import React from "react";
import { Controls, ControlButton } from "reactflow";
import { Maximize2, Minimize2 } from "lucide-react";

interface MapControlsProps {
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
}

export const MapControls: React.FC<MapControlsProps> = ({
  isFullscreen,
  onToggleFullscreen,
}) => {
  return (
    <Controls
      position="bottom-right"
      showInteractive={false}
      showFitView={true}
      fitViewOptions={{ padding: 0.15, duration: 350 }}
      className="!bg-white dark:!bg-gray-800 !border-gray-200 dark:!border-gray-600 !shadow-lg !rounded-xl !bottom-12 !right-2 md:!right-8 !scale-75 md:!scale-100 origin-bottom-right"
    >
      <ControlButton
        onClick={onToggleFullscreen}
        title={
          isFullscreen ? "Salir de Pantalla Completa" : "Pantalla Completa"
        }
        aria-label={
          isFullscreen ? "Salir de Pantalla Completa" : "Pantalla Completa"
        }
        className="!w-8 !h-8 md:!w-9 md:!h-9 hover:!bg-gray-100 dark:hover:!bg-gray-700 transition-colors"
      >
        {isFullscreen ? (
          <Minimize2 size={14} className="md:!w-4 md:!h-4" />
        ) : (
          <Maximize2 size={14} className="md:!w-4 md:!h-4" />
        )}
      </ControlButton>
    </Controls>
  );
};
