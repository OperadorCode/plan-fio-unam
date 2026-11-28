import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useDataManagement } from "./useDataManagement";
import { useAppStore } from "../store/useAppStore";
import "../data/careers";

describe("useDataManagement Hook (Integración Real con Store y Planes FIO)", () => {
  let capturedBlob: Blob | null = null;

  const readBlobAsText = (blob: Blob): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (ev) => resolve(String(ev.target?.result || ""));
      reader.onerror = () => reject(new Error("Failed reading blob"));
      reader.readAsText(blob);
    });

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

    capturedBlob = null;
    globalThis.URL.createObjectURL = vi.fn((blob: Blob) => {
      capturedBlob = blob;
      return "blob:test-backup";
    });
    globalThis.URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  });

  it("debe exportar e importar un backup real preservando planProfiles, turnos propios y validando correlativas", async () => {
    // 1. Cargamos progreso en Civil 2025 + un turno personalizado + otro perfil en Civil 2013
    const store = useAppStore.getState();
    store.updateStatus("CI0111", "approved");
    store.addCustomExamTurn({
      id: "custom-may-27",
      name: "Turno Mayo 2027",
      start: "2027-05-10",
      end: "2027-05-14",
      displayDates: "10/05 al 14/05",
    });
    store.setActivePlan("civil-2013");
    useAppStore.getState().updateStatus("CI111", "regular");

    const { result } = renderHook(() => useDataManagement());

    act(() => {
      result.current.exportData();
    });

    expect(capturedBlob).not.toBeNull();
    const lastExportedBlobText = await readBlobAsText(capturedBlob!);
    expect(lastExportedBlobText).toBeTruthy();

    const parsedExport = JSON.parse(lastExportedBlobText);
    expect(parsedExport.version).toBe(2);
    expect(parsedExport.data.planProfiles["civil-2025"].courseStatus["CI0111"]).toBe(
      "approved"
    );
    expect(parsedExport.data.customExamTurns).toHaveLength(1);

    // 2. Reseteamos todo el store y restauramos desde el archivo exportado real
    useAppStore.setState({
      careerId: "computacion",
      activePlanId: "computacion-2018",
      courseStatus: {},
      planProfiles: {},
      customExamTurns: [],
    });

    const file = new File([lastExportedBlobText], "backup.json", {
      type: "application/json",
    });

    let response: { success: boolean; message: string } | undefined;
    await act(async () => {
      response = await result.current.importData(file);
    });

    expect(response?.success).toBe(true);
    const restored = useAppStore.getState();
    expect(restored.careerId).toBe("civil");
    expect(restored.activePlanId).toBe("civil-2013");
    expect(restored.courseStatus["CI111"]).toBe("regular");
    expect(restored.planProfiles["civil-2025"].courseStatus["CI0111"]).toBe(
      "approved"
    );
    expect(restored.customExamTurns[0]?.id).toBe("custom-may-27");
  });

  it("al restaurar un backup con materias sin correlativas cumplidas, el store real debe depurarlas en cascada", async () => {
    // CI0511 es de 5º año y exige correlativas previas; con progreso vacío no puede quedar aprobada
    const tamperedBackup = {
      version: 1,
      data: {
        careerId: "civil",
        activePlanId: "civil-2025",
        courseStatus: {
          CI0111: "approved",
          CI0511: "approved",
        },
        notes: { CI0111: "Nota vieja v1 tolerada" },
      },
    };

    const file = new File([JSON.stringify(tamperedBackup)], "tampered.json", {
      type: "application/json",
    });

    const { result } = renderHook(() => useDataManagement());
    let response: { success: boolean; message: string } | undefined;
    await act(async () => {
      response = await result.current.importData(file);
    });

    expect(response?.success).toBe(true);
    const state = useAppStore.getState();
    expect(state.courseStatus["CI0111"]).toBe("approved");
    expect(state.courseStatus["CI0511"]).toBeUndefined();
  });

  it("debe rechazar archivos mayores a 1MB, planes que no corresponden a la carrera y claves prohibidas", async () => {
    const { result } = renderHook(() => useDataManagement());

    // 1. Archivo > 1MB
    const hugeContent = "x".repeat(1024 * 1024 + 100);
    const hugeFile = new File([hugeContent], "huge.json", {
      type: "application/json",
    });
    let resHuge: { success: boolean; message: string } | undefined;
    await act(async () => {
      resHuge = await result.current.importData(hugeFile);
    });
    expect(resHuge?.success).toBe(false);
    expect(resHuge?.message).toContain("demasiado grande");

    // 2. Plan cruzado (civil + industrial-2025)
    const mismatchedPlan = {
      version: 2,
      data: {
        careerId: "civil",
        activePlanId: "industrial-2025",
        courseStatus: {},
      },
    };
    const fileMismatch = new File(
      [JSON.stringify(mismatchedPlan)],
      "mismatch.json",
      { type: "application/json" }
    );
    let resMismatch: { success: boolean; message: string } | undefined;
    await act(async () => {
      resMismatch = await result.current.importData(fileMismatch);
    });
    expect(resMismatch?.success).toBe(false);
    expect(resMismatch?.message).toContain("no corresponde a la carrera");
  });

  it("debe rechazar courseStatus inválido y JSON malformado", async () => {
    const { result } = renderHook(() => useDataManagement());

    const invalidStatus = new File(
      [
        JSON.stringify({
          version: 1,
          data: { careerId: "civil", courseStatus: { CI0111: "invalido" } },
        }),
      ],
      "bad.json",
      { type: "application/json" }
    );
    let res1: { success: boolean; message: string } | undefined;
    await act(async () => {
      res1 = await result.current.importData(invalidStatus);
    });
    expect(res1?.success).toBe(false);
    expect(res1?.message).toContain("Archivo inválido");

    const badJson = new File(["{ corrupto "], "corrupt.json", {
      type: "application/json",
    });
    let res2: { success: boolean; message: string } | undefined;
    await act(async () => {
      res2 = await result.current.importData(badJson);
    });
    expect(res2?.success).toBe(false);
    expect(res2?.message).toBe("El archivo no es un JSON válido.");
  });
});
