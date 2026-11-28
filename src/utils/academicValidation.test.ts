import { describe, it, expect } from "vitest";
import { validateCourseStatus } from "./academicValidation";
import { allPlans } from "../data/careers";
import type { CourseStatusMap } from "../types";

describe("academicValidation con Planes Reales de la FIO", () => {
  it("Plan 2013 (Civil): aplica bloqueo global de 1º año completo para cursar 3º año", () => {
    const plan = allPlans["civil-2013"];
    // Tomamos una materia de 3º año: aunque aprobemos sus correlativas directas, si falta una materia de 1º año sin relación directa (ej. CI122 Química o CI114), debe bloquearse
    const year1Ids = plan.coursesData["1"].map((c) => c.id);
    const year2Ids = plan.coursesData["2"].map((c) => c.id);
    const target3 = plan.coursesData["3"][0];

    const partialStatus: CourseStatusMap = {};
    // Aprobamos todas las de 1º y 2º EXCEPTO la última de 1º año (que no sea correlativa directa si es posible)
    const unrelatedFirstYear = year1Ids.find(
      (id) =>
        !target3.requiredRegularToCourse.includes(id) &&
        !target3.requiredApprovedToCourse.includes(id)
    )!;

    [...year1Ids, ...year2Ids].forEach((id) => {
      if (id !== unrelatedFirstYear) partialStatus[id] = "approved";
    });
    partialStatus[target3.id] = "regular";

    const resBlocked = validateCourseStatus(partialStatus, plan, {}, {});
    expect(resBlocked.courseStatus[target3.id]).toBeUndefined();

    // Al aprobar la materia faltante de 1º año, queda habilitada
    partialStatus[unrelatedFirstYear] = "approved";
    partialStatus[target3.id] = "regular";
    const resAllowed = validateCourseStatus(partialStatus, plan, {}, {});
    expect(resAllowed.courseStatus[target3.id]).toBe("regular");
  });

  it("Plan 2025 (Civil): NO aplica el bloqueo global del Plan 2013; se rige solo por correlativas explícitas", () => {
    const plan = allPlans["civil-2025"];
    // Buscamos una materia de 3º año y aprobamos únicamente su cadena de correlativas explícitas
    const target3 = plan.coursesData["3"][0];
    const status: CourseStatusMap = {};

    // Aprobamos 1º y 2º excepto CI0125 (Ing. Civil y Producción) si no es previa directa de target3
    [...plan.coursesData["1"], ...plan.coursesData["2"]].forEach((c) => {
      if (c.id !== "CI0125") status[c.id] = "approved";
    });
    status[target3.id] = "regular";

    const result = validateCourseStatus(status, plan, {}, {});
    expect(result.courseStatus[target3.id]).toBe("regular");
  });

  it("Computación 2018: valida correctamente la selección de optativas reales en slots ICO5I / ICO5II", () => {
    const plan = allPlans["computacion-2018"];
    // ICO523 (Seguridad en Sistemas) exige IC511 de 5º año regular; ICO524 (Modelos y Simulación) solo exige 3º año 2º C.
    const optSeguridad = "ICO523";
    const optModelos = "ICO524";

    // Con 0% de avance, el slot ICO5I se depura
    const emptyRes = validateCourseStatus(
      { ICO5I: "regular" },
      plan,
      { ICO5I: optModelos },
      {}
    );
    expect(emptyRes.courseStatus["ICO5I"]).toBeUndefined();

    // Con 1º a 4º año aprobados (sin IC511 de 5º año): ICO523 sigue bloqueada, mientras que ICO524 sí puede aprobarse
    const status1to4: CourseStatusMap = {};
    ["1", "2", "3", "4"].forEach((y) =>
      plan.coursesData[y].forEach((c) => {
        status1to4[c.id] = "approved";
      })
    );

    const blockedSeguridad = validateCourseStatus(
      { ...status1to4, ICO5I: "regular" },
      plan,
      { ICO5I: optSeguridad },
      {}
    );
    expect(blockedSeguridad.courseStatus["ICO5I"]).toBeUndefined();

    const okRes = validateCourseStatus(
      { ...status1to4, ICO5I: "approved" },
      plan,
      { ICO5I: optModelos },
      { "dic-1-26": ["ICO5I"] }
    );
    expect(okRes.courseStatus["ICO5I"]).toBe("approved");
    // Y limpia automáticamente ICO5I de la mesa de examen planificada al aprobarse
    expect(okRes.examPlan["dic-1-26"]).not.toContain("ICO5I");
  });

  it("Electromecánica 2025: comodín 'ALL' en Proyecto Integrador (EM0515) excluye PPS de la condición de final sin ciclo", () => {
    const plan = allPlans["electromecanica-2025"];
    const status: CourseStatusMap = {};

    Object.values(plan.coursesData)
      .flat()
      .forEach((c) => {
        if (c.id !== "EM0515" && c.id !== "PPS") {
          status[c.id] = "approved";
        }
      });

    // EM0515 pide PPS regular para cursar y ALL para final
    status["PPS"] = "regular";
    status["EM0515"] = "approved";

    const result = validateCourseStatus(status, plan, {}, {});
    expect(result.courseStatus["EM0515"]).toBe("approved");
  });

  it("Degrada de 'approved' a 'regular' si falta un final correlativo ('requiredApprovedToFinal')", () => {
    const plan = allPlans["civil-2025"];
    // CI0121 (Álgebra 2) pide CI0111 regular para cursar y CI0111 aprobada para rendir final
    const status: CourseStatusMap = {
      CI0111: "regular",
      CI0121: "approved",
    };

    const result = validateCourseStatus(status, plan, {}, {});
    expect(result.courseStatus["CI0121"]).toBe("regular");
  });
});
