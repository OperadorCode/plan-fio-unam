/**
 * Valida y propaga cambios de estado en las materias basándose en las correlativas del plan.
 *
 * Reglas:
 * 1. Para estar REGULAR/CURSANDO:
 *    - Todas las correlativas de 'requiredRegularToCourse' tienen que estar REGULAR o APROBADA.
 *    - Todas las correlativas de 'requiredApprovedToCourse' tienen que estar APROBADA.
 *    - Se deben cumplir las reglas globales de avance por bloques (en planes donde apliquen).
 * 2. Para estar APROBADO (Final):
 *    - Se debe cumplir lo anterior.
 *    - Todas las correlativas de 'requiredApprovedToFinal' (finales previos) tienen que estar APROBADA.
 */

import type { CourseStatusMap, StudyPlan, Course } from "../types";
import {
  isApproved,
  isRegular,
  checkPrerequisites,
  getGlobalBlockMissing,
} from "./logic";

export const validateCourseStatus = (
  initialStatus: CourseStatusMap,
  plan: StudyPlan,
  selectedElectives: Record<string, string>,
  currentExamPlan: Record<string, string[]>
): { courseStatus: CourseStatusMap; examPlan: Record<string, string[]> } => {
  const updatedStatus = { ...initialStatus };
  const allCoursesRaw = Object.values(plan.coursesData).flat();

  let hasChanges = true;
  let iterations = 0;
  const MAX_ITERATIONS = Math.max(allCoursesRaw.length, 10);

  while (hasChanges && iterations < MAX_ITERATIONS) {
    hasChanges = false;
    iterations++;

    allCoursesRaw.forEach((course) => {
      const effectiveCourse = resolveEffectiveCourse(
        course,
        selectedElectives,
        plan
      );

      const currentS = updatedStatus[effectiveCourse.id];
      if (!currentS || currentS === "pending") return;

      // 1. Verificar correlativas para REGULARIZAR/CURSAR
      const reqsRegularOk = checkPrerequisites(
        effectiveCourse.requiredRegularToCourse,
        isRegular,
        updatedStatus,
        effectiveCourse.id,
        allCoursesRaw
      );

      // 2. Verificar finales requeridos para CURSAR
      const reqsFinalForCursadaOk = checkPrerequisites(
        effectiveCourse.requiredApprovedToCourse,
        isApproved,
        updatedStatus,
        effectiveCourse.id,
        allCoursesRaw
      );

      // 3. Verificar reglas globales por bloque/año (unificadas con getGlobalBlockMissing)
      let globalRulesOk = true;
      if (reqsRegularOk && reqsFinalForCursadaOk) {
        globalRulesOk =
          getGlobalBlockMissing(effectiveCourse, updatedStatus, plan).length ===
          0;
      }

      if (!reqsRegularOk || !reqsFinalForCursadaOk || !globalRulesOk) {
        delete updatedStatus[effectiveCourse.id];
        hasChanges = true;
        return;
      }

      // 4. Verificar correlativas para FINAL (Solo si está 'approved')
      if (currentS === "approved") {
        const reqsFinalOk = checkPrerequisites(
          effectiveCourse.requiredApprovedToFinal,
          isApproved,
          updatedStatus,
          effectiveCourse.id,
          allCoursesRaw
        );

        if (!reqsFinalOk) {
          updatedStatus[effectiveCourse.id] = "regular";
          hasChanges = true;
        }
      }
    });
  }

  if (import.meta.env.DEV && iterations >= MAX_ITERATIONS) {
    console.warn(
      `[academicValidation] La cascada NO convergió después de ${iterations} iteraciones. ` +
        `Posible ciclo en correlativas o plan demasiado grande (${allCoursesRaw.length} materias).`
    );
  }

  // Limpiar Exámenes Planificados si la materia se aprueba
  const updatedExamPlan = { ...currentExamPlan };

  Object.keys(updatedStatus).forEach((courseId) => {
    if (updatedStatus[courseId] === "approved") {
      Object.keys(updatedExamPlan).forEach((period) => {
        const exams = updatedExamPlan[period];
        if (exams.includes(courseId)) {
          updatedExamPlan[period] = exams.filter((id) => id !== courseId);
        }
      });
    }
  });

  return {
    courseStatus: updatedStatus,
    examPlan: updatedExamPlan,
  };
};

/**
 * Helper para resolver si usamos el slot o la opción elegida
 */
const resolveEffectiveCourse = (
  course: Course,
  selectedElectives: Record<string, string>,
  plan: StudyPlan
): Course => {
  if (course.isElectiveSlot) {
    const selectedOptionId = selectedElectives[course.id];
    if (selectedOptionId) {
      const optionData = plan.electivesData?.[course.electiveGroup!]?.find(
        (o) => o.id === selectedOptionId
      );
      if (optionData) {
        return { ...optionData, id: course.id };
      }
    }
  }
  return course;
};
