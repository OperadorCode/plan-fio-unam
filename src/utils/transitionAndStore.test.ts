import { describe, it, expect, beforeEach } from "vitest";
import { renderHook } from "@testing-library/react";
import { simulateMigration } from "./transitionAnalysis";
import { checkAllTitles } from "./titleValidation";
import { useCreditProgress } from "../hooks/useCreditProgress";
import { useAppStore } from "../store/useAppStore";
import { allPlans } from "../data/careers";
import { electronicaEquivalencias } from "../data/careers/electronica/equivalencias";
import { creditos2025 as electronicaCreditos } from "../data/careers/electronica/creditos2025";
import { creditos2025 as industrialCreditos } from "../data/careers/industrial/creditos2025";

describe("Transición de Planes, Títulos Intermedios (BUI) y Multi-Perfil", () => {
  beforeEach(() => {
    localStorage.clear();
    useAppStore.setState({
      careerId: "civil",
      activePlanId: "civil-2025",
      courseStatus: {},
      examPlan: {},
      calendarEvents: {},
      selectedElectives: {},
      planProfiles: {},
      customExamTurns: [],
    });
  });

  it("unifica el criterio del BUI entre simulateMigration y useCreditProgress (incluyendo Electrónica e Industrial donde CB+TB < 136)", () => {
    const targetElectronica = allPlans["electronica-2025"];
    const allElecCourses = Object.values(targetElectronica.coursesData).flat();
    const buiElecIds = allElecCourses
      .filter((c) => c.isBUI === true)
      .map((c) => c.id);

    expect(buiElecIds.length).toBeGreaterThan(0);

    // Verificar vía checkAllTitles
    const titlesCheck = checkAllTitles(
      buiElecIds,
      allElecCourses,
      "isTUEA"
    );
    expect(titlesCheck.bui).toBe(true);
    expect(titlesCheck.intermediateTitle).toBe(false);

    // Verificar vía useCreditProgress que el BUI también figura listo con exactamente esos mismos IDs
    const { result: elecHook } = renderHook(() =>
      useCreditProgress(
        electronicaCreditos,
        buiElecIds,
        "Técnico Universitario en Electrónica de Automatización",
        "isTUEA",
        buiElecIds
      )
    );
    expect(elecHook.current.blockProgress.isBachelorReady).toBe(true);

    // Y lo mismo en Industrial 2025 (donde CB+TB suma 111 créditos)
    const targetInd = allPlans["industrial-2025"];
    const buiIndIds = Object.values(targetInd.coursesData)
      .flat()
      .filter((c) => c.isBUI === true)
      .map((c) => c.id);

    const { result: indHook } = renderHook(() =>
      useCreditProgress(
        industrialCreditos,
        buiIndIds,
        "Técnico Universitario en Gestión de Procesos de Producción",
        "isTUGPP",
        buiIndIds
      )
    );
    expect(indHook.current.blockProgress.isBachelorReady).toBe(true);
  });

  it("simulateMigration transfiere aprobadas, regulares combinadas y nunca regala materias con sourceIds vacíos", () => {
    const targetPlan = allPlans["electronica-2025"];
    const simEmpty = simulateMigration(
      [],
      [],
      electronicaEquivalencias,
      targetPlan,
      "isTUEA"
    );
    expect(simEmpty.courses2025Approved).toHaveLength(0);
    expect(simEmpty.courses2025Regular).toHaveLength(0);

    // Si aprueba ET111 (Álgebra y Geometría Analítica 2013), debe acreditar sus equivalentes directas en 2025
    const simWithAlgebra = simulateMigration(
      ["ET111"],
      ["ET112"],
      electronicaEquivalencias,
      targetPlan,
      "isTUEA"
    );
    expect(simWithAlgebra.courses2025Approved).toContain("ET0111");
    expect(simWithAlgebra.courses2025Regular.length).toBeGreaterThan(0);
  });

  it("useAppStore preserva perfiles independientes al alternar de plan/carrera y gestiona mesas personalizadas", () => {
    const store = useAppStore.getState();

    // En civil-2025 (por defecto) aprobamos CI0111
    store.updateStatus("CI0111", "approved");
    expect(useAppStore.getState().courseStatus["CI0111"]).toBe("approved");

    // Pasamos a civil-2013 y aprobamos CI111
    useAppStore.getState().setActivePlan("civil-2013");
    expect(useAppStore.getState().courseStatus["CI0111"]).toBeUndefined();
    useAppStore.getState().updateStatus("CI111", "approved");

    // Cambiamos de carrera a computacion y volvemos a civil (debe restaurar civil-2025 intacto)
    useAppStore.getState().setCareer("computacion");
    expect(useAppStore.getState().activePlanId).toBe("computacion-2018");

    useAppStore.getState().setCareer("civil");
    expect(useAppStore.getState().activePlanId).toBe("civil-2025");
    expect(useAppStore.getState().courseStatus["CI0111"]).toBe("approved");

    // Si eliminamos una mesa personalizada, también se limpia del examPlan
    useAppStore.getState().addCustomExamTurn({
      id: "custom-1",
      name: "Mesa Especial",
      start: "2027-06-01",
      end: "2027-06-02",
      displayDates: "01/06 al 02/06",
    });
    useAppStore.getState().addExamToPlan("custom-1", "CI0112");
    expect(useAppStore.getState().examPlan["custom-1"]).toContain("CI0112");

    useAppStore.getState().removeCustomExamTurn("custom-1");
    expect(useAppStore.getState().customExamTurns).toHaveLength(0);
    expect(useAppStore.getState().examPlan["custom-1"]).toBeUndefined();
  });
});
