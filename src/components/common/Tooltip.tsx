// -----------------------------------------------------------------------------
// Tooltip.tsx
// Componente Tooltip reutilizable con posicionamiento inteligente, soporte móvil
// y superficie 100% opaca en Modo Claro y Modo Oscuro.
// -----------------------------------------------------------------------------

import React, { useState, useRef, useLayoutEffect, useCallback } from "react";
import { createPortal } from "react-dom";

interface TooltipProps {
  content: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  forceVisible?: boolean;
}

const Tooltip: React.FC<TooltipProps> = ({
  content,
  children,
  className = "",
  forceVisible = false,
}) => {
  const [isHovered, setIsHovered] = useState(false);

  const triggerRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);

  const isVisible = isHovered || forceVisible;

  const updatePosition = useCallback(() => {
    const triggerEl = triggerRef.current;
    const tooltipEl = tooltipRef.current;
    if (!triggerEl || !tooltipEl) return;

    const rect = triggerEl.getBoundingClientRect();
    const tooltipRect = tooltipEl.getBoundingClientRect();
    const windowWidth = window.innerWidth;
    const padding = 12;

    let left = rect.left + rect.width / 2;
    let top = rect.top - 10;
    let placeBelow = false;

    if (left + tooltipRect.width / 2 > windowWidth - padding) {
      left = windowWidth - tooltipRect.width / 2 - padding;
    }
    if (left - tooltipRect.width / 2 < padding) {
      left = tooltipRect.width / 2 + padding;
    }

    // Si choca con el header fijo superior (~72px), mostrar debajo del elemento
    if (rect.top - tooltipRect.height < 72) {
      top = rect.bottom + 10;
      placeBelow = true;
    }

    tooltipEl.style.top = `${top}px`;
    tooltipEl.style.left = `${left}px`;
    tooltipEl.style.transform = placeBelow
      ? "translate(-50%, 0)"
      : "translate(-50%, -100%)";
  }, []);

  useLayoutEffect(() => {
    if (!isVisible) return;

    updatePosition();
    const rafId = requestAnimationFrame(updatePosition);

    window.addEventListener("scroll", updatePosition, true);
    window.addEventListener("resize", updatePosition);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", updatePosition, true);
      window.removeEventListener("resize", updatePosition);
    };
  }, [isVisible, content, updatePosition]);

  return (
    <>
      <div
        ref={triggerRef}
        className={`inline-block ${className}`}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {children}
      </div>

      {isVisible &&
        createPortal(
          <div
            ref={tooltipRef}
            role="tooltip"
            style={{
              top: 0,
              left: 0,
              transform: "translate(-50%, -100%)",
            }}
            className="fixed z-[9999] pointer-events-none w-max max-w-[260px] sm:max-w-[300px]"
          >
            <div className="animate-tooltip-in bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-100 text-[11px] sm:text-xs rounded-xl p-3.5 shadow-[0_12px_32px_-4px_rgba(15,23,42,0.22)] dark:shadow-[0_14px_34px_-4px_rgba(0,0,0,0.75)] border border-gray-200 dark:border-gray-700 ring-1 ring-black/5 dark:ring-white/10 break-words leading-relaxed">
              {content}
            </div>
          </div>,
          document.body
        )}
    </>
  );
};

export default Tooltip;
