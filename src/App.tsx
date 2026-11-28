/**
 * Componente raíz de la aplicación que orquesta la interfaz principal.
 */

import { useState, useMemo, useEffect, lazy, Suspense } from "react";
import Header from "./components/common/Header";
import Footer from "./components/common/Footer";
import { useAppStore } from "./store/useAppStore";
import { usePlanContext } from "./context/PlanContext";
import { TRANSITION_METADATA } from "./data/careers/metadata";
import {
  Map,
  Table,
  CalendarDays,
  ArrowRightLeft,
  ClipboardList,
} from "lucide-react";
import { ErrorBoundary } from "./components/common/ErrorBoundary";
import { LoadingScreen } from "./components/common/LoadingScreen";
import { useAppShortcuts } from "./hooks/useAppShortcuts";
import { useCourseNavigation } from "./hooks/useCourseNavigation";
import type { TabId } from "./types";

import { MainLayout } from "./components/layout/MainLayout";
import { HeroSection } from "./components/layout/HeroSection";
import { TabContent } from "./components/layout/TabContent";

const CommandPalette = lazy(() => import("./components/common/CommandPalette"));

function App() {
  const [activeTab, setActiveTab] = useState<TabId>("table");
  const [isPaletteEverOpened, setIsPaletteEverOpened] = useState(false);

  const careerId = useAppStore((state) => state.careerId);
  const activePlanId = useAppStore((state) => state.activePlanId);

  const { currentPlan, allCourses, loading } = usePlanContext();

  const transitionMeta = TRANSITION_METADATA[careerId];
  const showTransitionTabs = Boolean(
    transitionMeta && activePlanId !== transitionMeta.targetPlanId
  );

  useAppShortcuts(setActiveTab);
  useCourseNavigation(activeTab, setActiveTab);

  useEffect(() => {
    const handleOpen = () => setIsPaletteEverOpened(true);
    const handleKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        setIsPaletteEverOpened(true);
      }
    };
    window.addEventListener("open-command-palette", handleOpen);
    window.addEventListener("keydown", handleKey);
    return () => {
      window.removeEventListener("open-command-palette", handleOpen);
      window.removeEventListener("keydown", handleKey);
    };
  }, []);

  useEffect(() => {
    if (
      (activeTab === "transition" || activeTab === "equivalencies") &&
      !showTransitionTabs
    ) {
      setTimeout(() => setActiveTab("table"), 0);
    }
  }, [activeTab, showTransitionTabs]);

  useEffect(() => {
    const handleTabNavigation = (e: CustomEvent<{ tabId: TabId }>) => {
      setActiveTab(e.detail.tabId);
    };
    window.addEventListener(
      "navigate-to-tab",
      handleTabNavigation as EventListener
    );
    return () => {
      window.removeEventListener(
        "navigate-to-tab",
        handleTabNavigation as EventListener
      );
    };
  }, []);

  const tabs = useMemo(
    () => [
      {
        id: "table" as const,
        label: "Plan de Estudios",
        shortLabel: "Plan",
        icon: Table,
        show: true,
      },
      {
        id: "map" as const,
        label: "Mapa de Correlatividades",
        shortLabel: "Mapa",
        icon: Map,
        show: true,
      },
      {
        id: "transition" as const,
        label: "Actualizar Plan",
        shortLabel: "Transición",
        icon: ArrowRightLeft,
        show: showTransitionTabs,
      },
      {
        id: "equivalencies" as const,
        label: "Equivalencias",
        shortLabel: "Equival.",
        icon: ClipboardList,
        show: showTransitionTabs,
      },
      {
        id: "agenda" as const,
        label: "Agenda Académica",
        shortLabel: "Agenda",
        icon: CalendarDays,
        show: true,
      },
    ],
    [showTransitionTabs]
  );

  if (loading || !currentPlan) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <LoadingScreen message="Cargando plan de estudios..." />
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <MainLayout
        activeTab={activeTab}
        onTabChange={setActiveTab}
        tabs={tabs}
        header={<Header />}
      >
        <div className="flex flex-col min-h-screen">
          {isPaletteEverOpened && (
            <Suspense fallback={null}>
              <CommandPalette defaultOpen />
            </Suspense>
          )}

          <div className="flex-grow container mx-auto px-4 py-6 md:py-8 max-w-7xl">
            <HeroSection
              activeTab={activeTab}
              allCourses={allCourses}
            />

            <TabContent
              activeTab={activeTab}
              currentPlan={currentPlan}
              careerId={careerId}
            />
          </div>
          <Footer />
        </div>
      </MainLayout>
    </ErrorBoundary>
  );
}

export default App;
