/**
 * Esquema de validación para los archivos de backup (restore).
 * Asegura que el JSON importado tenga la estructura correcta y límites seguros
 * antes de ser procesado por el store.
 */

import { z } from "zod";
import { ExamDateSchema } from "./calendarSchemas";

const CourseStatusEnum = z.enum(["approved", "regular", "pending"]);

const MAX_COURSE_ENTRIES = 500;
const MAX_NOTE_LENGTH = 10000;
const MAX_EVENT_TEXT_LENGTH = 500;
const MAX_EVENTS_PER_DATE = 50;
const MAX_DATE_ENTRIES = 500;
const MAX_ID_LENGTH = 100;
const MAX_CUSTOM_TURNS = 100;
const MAX_PROFILES = 25;

const safeRecordKey = z
  .string()
  .min(1)
  .max(MAX_ID_LENGTH)
  .refine(
    (key) => !["__proto__", "constructor", "prototype"].includes(key),
    { message: "Key de record no permitida" }
  );

const CourseStatusMapSchema = z
  .record(safeRecordKey, CourseStatusEnum)
  .refine((obj) => Object.keys(obj).length <= MAX_COURSE_ENTRIES, {
    message: `El backup no puede tener más de ${MAX_COURSE_ENTRIES} materias`,
  });

const SelectedElectivesSchema = z
  .record(safeRecordKey, z.string().max(MAX_ID_LENGTH))
  .refine((obj) => Object.keys(obj).length <= 50, {
    message: "Demasiadas materias electivas seleccionadas",
  });

const ExamPlanSchema = z
  .record(
    safeRecordKey,
    z.array(z.string().min(1).max(MAX_ID_LENGTH)).max(50)
  )
  .refine((obj) => Object.keys(obj).length <= 200, {
    message: "Demasiados turnos de examen registrados",
  });

export const PlanProfileSchema = z.object({
  courseStatus: CourseStatusMapSchema,
  selectedElectives: SelectedElectivesSchema.optional(),
  examPlan: ExamPlanSchema.optional(),
  // Retrocompatibilidad con backups anteriores que incluían notes
  notes: z.record(safeRecordKey, z.string().max(MAX_NOTE_LENGTH)).optional(),
});

export const BackupContentSchema = z.object({
  careerId: z
    .string()
    .min(1, "El ID de la carrera es obligatorio")
    .max(MAX_ID_LENGTH),
  activePlanId: z.string().min(1).max(MAX_ID_LENGTH).optional(),
  courseStatus: CourseStatusMapSchema,
  selectedElectives: SelectedElectivesSchema.optional(),
  examPlan: ExamPlanSchema.optional(),
  notes: z.record(safeRecordKey, z.string().max(MAX_NOTE_LENGTH)).optional(),
  calendarEvents: z
    .record(
      safeRecordKey,
      z.array(z.string().min(1).max(MAX_EVENT_TEXT_LENGTH)).max(MAX_EVENTS_PER_DATE)
    )
    .refine((obj) => Object.keys(obj).length <= MAX_DATE_ENTRIES, {
      message: "Demasiadas fechas en la agenda personal",
    })
    .optional(),
  planProfiles: z
    .record(safeRecordKey, PlanProfileSchema)
    .refine((obj) => Object.keys(obj).length <= MAX_PROFILES, {
      message: "Demasiados perfiles de plan en el backup",
    })
    .optional(),
  customExamTurns: z.array(ExamDateSchema).max(MAX_CUSTOM_TURNS).optional(),
});

export const BackupFileSchema = z.object({
  version: z.number().int().min(1).max(10),
  timestamp: z
    .string()
    .datetime({ message: "Timestamp inválido ISO 8601" })
    .optional(),
  data: BackupContentSchema,
});

export type BackupFileDTO = z.infer<typeof BackupFileSchema>;
