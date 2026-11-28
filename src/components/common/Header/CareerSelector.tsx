import React, { useRef, useState, useEffect } from "react";
import { ChevronDown, Check, GraduationCap } from "lucide-react";
import { useAppStore } from "../../../store/useAppStore";
import { careersRegistry } from "../../../data/careers/metadata";
import { getCareerIcon } from "../../../utils/iconHelpers";

export const CareerSelector: React.FC = () => {
  const careerId = useAppStore((state) => state.careerId);
  const setCareer = useAppStore((state) => state.setCareer);
  const [isCareerOpen, setIsCareerOpen] = useState(false);

  const careerRef = useRef<HTMLDivElement>(null);
  const currentCareer = careersRegistry[careerId];

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        careerRef.current &&
        !careerRef.current.contains(event.target as Node)
      ) {
        setIsCareerOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={careerRef}>
      <button
        id="career-button"
        onClick={() => setIsCareerOpen(!isCareerOpen)}
        aria-haspopup="true"
        aria-expanded={isCareerOpen}
        aria-label={currentCareer?.name || "Seleccionar Carrera"}
        title={currentCareer?.name || "Seleccionar Carrera"}
        className={`
          flex items-center gap-1 px-2 py-1.5 rounded-md transition-colors duration-200
          ${
            isCareerOpen
              ? "bg-white dark:bg-gray-700 shadow-sm text-blue-700 dark:text-blue-400"
              : "text-blue-600 dark:text-gray-300 hover:bg-blue-50 dark:hover:bg-gray-700/50 hover:text-blue-800 dark:hover:text-white"
          }
        `}
      >
        {currentCareer ? (
          getCareerIcon(currentCareer.icon, 18)
        ) : (
          <GraduationCap size={18} />
        )}

        <ChevronDown
          size={13}
          className={`text-gray-400 opacity-80 transition-transform duration-200 ${
            isCareerOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {isCareerOpen && (
        <div className="fixed sm:absolute top-14 sm:top-full left-3 sm:left-0 right-3 sm:right-auto sm:mt-2 sm:w-72 max-w-[calc(100vw-1.5rem)] bg-white dark:bg-gray-800 rounded-xl shadow-xl border border-gray-200 dark:border-gray-700 overflow-hidden py-1 animate-fade-in z-50 origin-top-left">
          <div className="px-3 py-2 text-[10px] uppercase font-bold text-gray-500 dark:text-gray-400 border-b border-gray-100 dark:border-gray-700 mb-1 bg-gray-50 dark:bg-gray-800/50">
            Carreras Disponibles
          </div>
          {Object.values(careersRegistry).map((career) => {
            const isSelected = careerId === career.id;
            const isDisabled = !career.enabled;
            return (
              <button
                key={career.id}
                onClick={() => {
                  if (isDisabled) return;
                  if (!isSelected) {
                    setCareer(career.id);
                  }
                  setIsCareerOpen(false);
                }}
                disabled={isDisabled}
                className={`w-full text-left px-3.5 py-2.5 text-sm flex items-center justify-between gap-2 transition-colors
                  ${
                    isDisabled
                      ? "opacity-50 cursor-not-allowed"
                      : isSelected
                        ? "text-blue-600 dark:text-blue-400 font-semibold bg-blue-50 dark:bg-blue-900/20"
                        : "text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/50"
                  }
                `}
              >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <span
                    className={
                      isSelected
                        ? "text-blue-600 dark:text-blue-400"
                        : "text-gray-500 dark:text-gray-400"
                    }
                  >
                    {getCareerIcon(career.icon, 16)}
                  </span>
                  <span className="truncate">{career.name}</span>
                </div>
                {isSelected && <Check size={14} className="flex-shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
