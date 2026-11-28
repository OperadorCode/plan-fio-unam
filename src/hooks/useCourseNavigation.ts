import { useEffect } from "react";
import type { TabId } from "../types/navigation";

interface NavigateCourseDetail {
  courseId: string;
  targetElementId?: string;
  isElectiveOption?: boolean;
}

export const useCourseNavigation = (
  activeTab: TabId,
  setActiveTab: (tab: TabId) => void
) => {
  useEffect(() => {
    let mounted = true;
    let outerTimeout: ReturnType<typeof setTimeout>;
    let innerTimeout: ReturnType<typeof setTimeout>;

    const handleNavigation = (e: CustomEvent<NavigateCourseDetail>) => {
      const { courseId, targetElementId, isElectiveOption } = e.detail;
      const domId = targetElementId || courseId;

      if (activeTab === "map" && !isElectiveOption) {
        window.dispatchEvent(
          new CustomEvent("focus-map-course", {
            detail: { courseId: domId },
          })
        );
        return;
      }

      setActiveTab("table");
      outerTimeout = setTimeout(() => {
        if (!mounted) return;
        const element = document.getElementById(`course-${domId}`);
        if (element) {
          element.scrollIntoView({ behavior: "smooth", block: "center" });
          element.classList.add("ring-4", "ring-blue-500/50", "z-20");
          innerTimeout = setTimeout(() => {
            if (!mounted) return;
            element.classList.remove("ring-4", "ring-blue-500/50", "z-20");
          }, 2000);
        }
      }, 100);
    };

    window.addEventListener(
      "navigate-to-course",
      handleNavigation as EventListener
    );
    return () => {
      mounted = false;
      clearTimeout(outerTimeout);
      clearTimeout(innerTimeout);
      window.removeEventListener(
        "navigate-to-course",
        handleNavigation as EventListener
      );
    };
  }, [activeTab, setActiveTab]);
};
