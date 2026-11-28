/**
 * Suite exhaustiva de pruebas de integridad sobre los datos reales de la FIO:
 * - Esquemas estrictos Zod (sin claves fantasma ni errores de tipeo en flags de títulos)
 * - Unicidad de IDs, coherencia temporal año/cuatrimestre, DAG sin ciclos y bloqueo en 0%
 * - Consistencia bidireccional entre plan2025, creditos2025, equivalencias y metadata.ts
 * - Integridad del calendario académico y turnos de examen
 */

import { describe, it, expect } from "vitest";
import {
  allPlans,
  careersRegistry,
  PLAN_METADATA,
  DEFAULT_PLAN_BY_CAREER,
} from "./careers";
import { StudyPlanSchema } from "../schemas/careerSchemas";
import { GeneralEventSchema, ExamDateSchema } from "../schemas/calendarSchemas";
import { generalEvents } from "./calendar/calendarConfig";
import { examDates } from "./calendar/examDates";
import { civilEquivalencias } from "./careers/civil/equivalencias";
import { electromecanicaEquivalencias } from "./careers/electromecanica/equivalencias";
import { electronicaEquivalencias } from "./careers/electronica/equivalencias";
import { industrialEquivalencias } from "./careers/industrial/equivalencias";
import { creditos2025 as civilCreditos } from "./careers/civil/creditos2025";
import { creditos2025 as electromecanicaCreditos } from "./careers/electromecanica/creditos2025";
import { creditos2025 as electronicaCreditos } from "./careers/electronica/creditos2025";
import { creditos2025 as industrialCreditos } from "./careers/industrial/creditos2025";
import { getMissingPrerequisites } from "../utils/logic";
import { isFirstSemester, isSecondSemester } from "../utils/courseUtils";
import type { StudyPlan, Course } from "../types";

describe("Validación de Integridad de Datos Reales (Carreras FIO)", () => {
  it("PLAN_METADATA y DEFAULT_PLAN_BY_CAREER deben coincidir exactamente con allPlans", () => {
    expect(Object.keys(PLAN_METADATA).sort()).toEqual(
      Object.keys(allPlans).sort()
    );

    Object.entries(allPlans).forEach(([id, plan]) => {
      const meta = PLAN_METADATA[id];
      expect(meta).toBeDefined();
      expect(meta.id).toBe(plan.id);
      expect(meta.careerId).toBe(plan.careerId);
      expect(meta.year).toBe(plan.year);
      expect(meta.active).toBe(plan.active);
    });

    Object.entries(careersRegistry).forEach(([careerId, career]) => {
      const defPlanId = DEFAULT_PLAN_BY_CAREER[careerId];
      expect(defPlanId).toBeDefined();
      expect(career.availablePlans).toContain(defPlanId);
      expect(allPlans[defPlanId]?.active).toBe(true);
    });
  });

  Object.values(allPlans).forEach((plan: StudyPlan) => {
    describe(`Plan: ${plan.name} (${plan.id})`, () => {
      it("Debe cumplir con el esquema Zod estricto (incluyendo bloques y flags de títulos)", () => {
        const result = StudyPlanSchema.safeParse(plan);
        if (!result.success) {
          console.error(
            `Error en esquema del plan ${plan.id}:`,
            result.error.format()
          );
        }
        expect(result.success).toBe(true);
      });

      it("No debe contener IDs de materias duplicados en todo el plan", () => {
        const seen = new Set<string>();
        const allCourses = [
          ...Object.values(plan.coursesData).flat(),
          ...Object.values(plan.electivesData || {}).flat(),
        ];

        allCourses.forEach((c) => {
          expect(
            seen.has(c.id),
            `ID duplicado '${c.id}' detectado en ${plan.id}`
          ).toBe(false);
          seen.add(c.id);
        });
      });

      it("Ninguna materia de 4º o 5º año debe quedar habilitada para cursar con progreso 0%", () => {
        const all: Course[] = [
          ...Object.values(plan.coursesData).flat(),
          ...Object.values(plan.electivesData || {}).flat(),
        ];
        const byId = Object.fromEntries(all.map((c) => [c.id, c]));

        Object.entries(plan.coursesData).forEach(([year, courses]) => {
          if (Number(year) < 4) return;
          courses.forEach((c) => {
            const missing = getMissingPrerequisites(c, true, {}, byId, plan);
            const hasRequirements =
              missing.regular.length > 0 || missing.approved.length > 0;
            expect(
              hasRequirements,
              `La materia ${c.id} (${c.name}) de ${year}º año en el plan ${plan.id} está desbloqueada con 0% de avance`
            ).toBe(true);
          });
        });
      });

      it("Todas las correlativas deben existir y respetar el orden cronológico (sin pedir años futuros)", () => {
        const yearByCourseId = new Map<string, number>();
        const courseById = new Map<string, Course>();

        Object.entries(plan.coursesData).forEach(([yearStr, courses]) => {
          const y = Number(yearStr);
          courses.forEach((c) => {
            yearByCourseId.set(c.id, y);
            courseById.set(c.id, c);
          });
        });

        if (plan.electivesData) {
          Object.values(plan.electivesData)
            .flat()
            .forEach((c) => {
              yearByCourseId.set(c.id, 5);
              courseById.set(c.id, c);
            });
        }

        const checkCourse = (c: Course, cYear: number) => {
          const refs = [
            ...c.requiredRegularToCourse,
            ...c.requiredApprovedToCourse,
            ...c.requiredApprovedToFinal,
          ];
          refs.forEach((refId) => {
            if (refId === "ALL") return;
            expect(
              courseById.has(refId),
              `La materia '${c.name}' (${c.id}) referencia a '${refId}' que NO existe en ${plan.id}`
            ).toBe(true);

            const prereqYear = yearByCourseId.get(refId)!;
            expect(
              prereqYear <= cYear,
              `Inversión temporal en ${plan.id}: '${c.id}' (${cYear}º año) pide '${refId}' (${prereqYear}º año)`
            ).toBe(true);

            if (prereqYear === cYear && isFirstSemester(c.regimen)) {
              const prereq = courseById.get(refId)!;
              expect(
                isSecondSemester(prereq.regimen),
                `Inversión cuatrimestral en ${plan.id}: '${c.id}' (1º C.) pide '${refId}' (2º C. del mismo año)`
              ).toBe(false);
            }
          });
        };

        Object.entries(plan.coursesData).forEach(([yearStr, courses]) => {
          courses.forEach((c) => checkCourse(c, Number(yearStr)));
        });
      });

      it("Los slots de electivas deben tener grupos válidos definidos en electivesData", () => {
        const slots = Object.values(plan.coursesData)
          .flat()
          .filter((c) => c.isElectiveSlot);

        slots.forEach((slot) => {
          const group = slot.electiveGroup;
          expect(group).toBeDefined();
          const options = plan.electivesData?.[group!];
          expect(options && options.length > 0).toBe(true);
        });
      });

      it("No debe tener dependencias circulares (debe ser un DAG válido)", () => {
        const allCourses: Course[] = [
          ...Object.values(plan.coursesData).flat(),
          ...Object.values(plan.electivesData || {}).flat(),
        ];
        const coursesById = new Map(allCourses.map((c) => [c.id, c]));
        const mainCourseIds = Object.values(plan.coursesData)
          .flat()
          .map((c) => c.id);

        const getDeps = (course: Course): string[] => {
          const rawDeps = [
            ...course.requiredRegularToCourse,
            ...course.requiredApprovedToCourse,
            ...course.requiredApprovedToFinal,
          ];
          const expanded: string[] = [];
          for (const d of rawDeps) {
            if (d === "ALL") {
              mainCourseIds.forEach((id) => {
                if (
                  id !== course.id &&
                  id !== "PPS" &&
                  id !== "PPP" &&
                  id !== "PPS001"
                ) {
                  expanded.push(id);
                }
              });
            } else {
              expanded.push(d);
            }
          }
          return Array.from(new Set(expanded));
        };

        const state = new Map<string, "visiting" | "visited">();

        const dfs = (id: string, path: string[]) => {
          const currentState = state.get(id);
          if (currentState === "visiting") {
            throw new Error(
              `Ciclo de correlativas detectado en ${plan.id}: ${[...path, id].join(" -> ")}`
            );
          }
          if (currentState === "visited") return;

          state.set(id, "visiting");
          const course = coursesById.get(id);
          if (course) {
            for (const depId of getDeps(course)) {
              dfs(depId, [...path, id]);
            }
          }
          state.set(id, "visited");
        };

        expect(() => {
          for (const c of allCourses) {
            dfs(c.id, []);
          }
        }).not.toThrow();
      });
    });
  });

  describe("Integridad Bidireccional de Equivalencias y Créditos (Planes 2025)", () => {
    const pairs = [
      {
        name: "Ingeniería Civil",
        originPlan: allPlans["civil-2013"],
        targetPlan: allPlans["civil-2025"],
        equivalencies: civilEquivalencias,
        credits: civilCreditos,
      },
      {
        name: "Ingeniería Electromecánica",
        originPlan: allPlans["electromecanica-2013"],
        targetPlan: allPlans["electromecanica-2025"],
        equivalencies: electromecanicaEquivalencias,
        credits: electromecanicaCreditos,
      },
      {
        name: "Ingeniería Electrónica",
        originPlan: allPlans["electronica-2013"],
        targetPlan: allPlans["electronica-2025"],
        equivalencies: electronicaEquivalencias,
        credits: electronicaCreditos,
      },
      {
        name: "Ingeniería Industrial",
        originPlan: allPlans["industrial-2013"],
        targetPlan: allPlans["industrial-2025"],
        equivalencies: industrialEquivalencias,
        credits: industrialCreditos,
      },
    ];

    pairs.forEach(({ name, originPlan, targetPlan, equivalencies, credits }) => {
      it(`${name}: todas las reglas de equivalencia deben apuntar a IDs reales`, () => {
        const originIds = new Set(
          Object.values(originPlan.coursesData)
            .flat()
            .map((c) => c.id)
        );
        const targetIds = new Set(
          Object.values(targetPlan.coursesData)
            .flat()
            .map((c) => c.id)
        );

        equivalencies.forEach((eq) => {
          expect(targetIds.has(eq.targetId)).toBe(true);
          eq.sourceIds.forEach((srcId) => {
            expect(originIds.has(srcId)).toBe(true);
          });
        });
      });

      it(`${name}: correspondencia 1 a 1 entre plan2025 y creditos2025 y suma exacta de créditos`, () => {
        const targetIds = new Set(
          Object.values(targetPlan.coursesData)
            .flat()
            .map((c) => c.id)
        );
        const creditIds = new Set<string>();
        let sumCre = 0;

        credits.plan_de_estudios.forEach((anioGroup) => {
          anioGroup.asignaturas.forEach((item) => {
            expect(
              targetIds.has(item.codigo),
              `${item.codigo} está en creditos2025 pero falta en plan2025 (${name})`
            ).toBe(true);
            creditIds.add(item.codigo);
            sumCre += item.CRE;
          });
        });

        targetIds.forEach((id) => {
          // En Electromecánica 2025, PPS figura como requisito curricular aparte de las asignaturas de la tabla de 280 créditos
          if (id === "PPS" && !creditIds.has("PPS")) return;
          expect(
            creditIds.has(id),
            `${id} está en plan2025 pero falta en creditos2025 (${name})`
          ).toBe(true);
        });

        expect(sumCre).toBe(credits.totales_plan_estudios.CRE_total);
      });
    });
  });

  describe("Integridad de Calendario Académico y Mesas Oficiales", () => {
    it("Todos los eventos generales deben cumplir GeneralEventSchema", () => {
      generalEvents.forEach((ev) => {
        expect(GeneralEventSchema.safeParse(ev).success).toBe(true);
      });
    });

    it("Todos los turnos oficiales deben cumplir ExamDateSchema y tener IDs únicos", () => {
      const ids = new Set<string>();
      examDates.forEach((turn) => {
        expect(ExamDateSchema.safeParse(turn).success).toBe(true);
        expect(ids.has(turn.id)).toBe(false);
        ids.add(turn.id);
      });
    });
  });
});
