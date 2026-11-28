/**
 * Definición estricta de esquemas de validación para la estructura de carreras y materias.
 * Usa `.strict()` para detectar inmediatamente cualquier error de tipeo en propiedades o flags de títulos.
 */

import { z } from "zod";

const CourseIdSchema = z
  .string()
  .min(1, "El ID de la materia no puede estar vacío");
const HoursSchema = z.union([z.string().min(1), z.number().nonnegative()]);

export const CourseSchema = z
  .object({
    id: CourseIdSchema,
    name: z.string().min(2, "El nombre de la materia es muy corto"),
    regimen: z.string().min(1, "El régimen es obligatorio (ej: '1º C.')"),
    hours: HoursSchema.optional(),

    credits: z.number().nonnegative().optional(),
    weeklyHours: z.number().nonnegative().optional(),
    totalHours: z.number().nonnegative().optional(),
    block: z.enum(["CB", "TB", "TA", "CC"]).optional(),

    isTULOC: z.boolean().optional(),
    isBUI: z.boolean().optional(),
    isTUGPP: z.boolean().optional(),
    isTUEM: z.boolean().optional(),
    isTUEA: z.boolean().optional(),

    requiredRegularToCourse: z.array(z.string()),
    requiredApprovedToCourse: z.array(z.string()),
    requiredApprovedToFinal: z.array(z.string()),
    criticality: z.number().optional(),
    equivalenceId: z.string().optional(),

    isElectiveSlot: z.boolean().optional(),
    electiveGroup: z.string().optional(),
  })
  .strict()
  .refine(
    (data) => {
      if (data.isElectiveSlot && !data.electiveGroup) {
        return false;
      }
      return true;
    },
    {
      message:
        "Si la materia es un slot electivo, debe tener definido un 'electiveGroup'",
      path: ["electiveGroup"],
    }
  );

export const StudyPlanSchema = z
  .object({
    id: z.string().min(1),
    careerId: z.string().min(1),
    name: z.string().min(1),
    year: z.number().int().min(1900),
    active: z.boolean(),

    coursesData: z.record(z.string(), z.array(CourseSchema)),
    electivesData: z.record(z.string(), z.array(CourseSchema)).optional(),
  })
  .strict();

export type CourseDTO = z.infer<typeof CourseSchema>;
export type StudyPlanDTO = z.infer<typeof StudyPlanSchema>;
