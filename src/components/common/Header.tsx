import React, { useState, useEffect } from "react";
import { GraduationCap } from "lucide-react";
import { useAppStore } from "../../store/useAppStore";
import { careersRegistry } from "../../data/careers/metadata";
import { getCareerIcon } from "../../utils/iconHelpers";
import { getCareerStyles } from "../../utils/styleHelpers";
import { CareerSelector } from "./Header/CareerSelector";
import { PlanSelector } from "./Header/PlanSelector";
import { HeaderActions } from "./Header/HeaderActions";

const SHORT_CAREER_NAMES: Record<string, string> = {
  civil: "Ing. Civil",
  electromecanica: "Electromecánica",
  electronica: "Electrónica",
  industrial: "Ing. Industrial",
  computacion: "Computación",
  mecatronica: "Mecatrónica",
  higiene: "Higiene y Seg.",
};

const Header: React.FC = () => {
  const careerId = useAppStore((state) => state.careerId);

  const [theme, setTheme] = useState(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("theme");
      if (saved === "dark" || saved === "light") return saved;
      return window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light";
    }
    return "light";
  });

  const currentCareer = careersRegistry[careerId];
  const styles = getCareerStyles(currentCareer?.color || "blue");

  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === "dark") root.classList.add("dark");
    else root.classList.remove("dark");
    localStorage.setItem("theme", theme);
  }, [theme]);

  const toggleTheme = () =>
    setTheme((prev) => (prev === "light" ? "dark" : "light"));

  return (
    <header className="sticky top-0 z-50 w-full bg-white/95 dark:bg-gray-900/95 backdrop-blur-sm border-b border-gray-200 dark:border-gray-800 transition-colors duration-0">
      <div className="container mx-auto px-2 sm:px-4 min-h-14 sm:min-h-16 py-2 flex items-center justify-between gap-1.5 sm:gap-4 flex-nowrap">
        <div className="flex items-center gap-2 sm:gap-3.5 flex-grow min-w-0">
          <div className="flex items-center gap-2 sm:gap-3 select-none min-w-0">
            <div
              className={`p-2 sm:p-2.5 rounded-xl ${styles.bg} ${styles.text} shadow-md ${styles.shadow} transition-colors duration-200 flex-shrink-0`}
            >
              {currentCareer ? (
                getCareerIcon(currentCareer.icon, 18)
              ) : (
                <GraduationCap size={18} />
              )}
            </div>

            <div className="flex flex-col leading-none min-w-0">
              <h1 className="font-extrabold text-gray-900 dark:text-white text-xs sm:text-base md:text-lg tracking-tight truncate max-w-[130px] sm:max-w-[200px] md:max-w-none m-0">
                <span className="sm:hidden">
                  {SHORT_CAREER_NAMES[careerId] || currentCareer?.name || "FIO"}
                </span>
                <span className="hidden sm:inline">
                  {currentCareer?.name || "Planificador FIO"}
                </span>
              </h1>
              <div className="hidden md:flex items-center gap-1.5 mt-1">
                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 uppercase tracking-wider">
                  Facultad de Ingeniería
                </span>
                <span className="text-[10px] text-gray-500 dark:text-gray-400 font-medium">
                  • UNaM
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center bg-gray-100 dark:bg-gray-800 rounded-lg p-0.5 sm:p-1 border border-gray-200 dark:border-gray-700 flex-shrink-0 relative z-40">
            <CareerSelector />
            <div className="w-px h-4 bg-gray-300 dark:bg-gray-600 mx-0.5 sm:mx-1"></div>
            <PlanSelector />
          </div>
        </div>

        <HeaderActions theme={theme} toggleTheme={toggleTheme} />
      </div>
    </header>
  );
};

export default Header;
