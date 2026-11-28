/**
 * Módulo de utilidades para la evaluación de lógica de negocio académica.
 * Provee funciones para la determinación de estados de cursada y validación de requisitos.
 */

import type { Course, CourseStatusMap, StudyPlan } from "../types";

export const isApproved = (
  courseId: string,
  statusMap: CourseStatusMap
): boolean => {
  return statusMap[courseId] === "approved";
};

export const isRegular = (
  courseId: string,
  statusMap: CourseStatusMap
): boolean => {
  const status = statusMap[courseId];
  return status === "regular" || status === "approved";
};

// ================== REGLAS GLOBALES POR BLOQUE/AÑO ==================

const isFirstSemester = (regimen: string): boolean =>
  regimen.includes("1º C") || regimen.includes("1°C") || regimen.includes("1° C");

const isSecondSemester = (regimen: string): boolean =>
  regimen.includes("2º C") || regimen.includes("2°C") || regimen.includes("2° C");

const checkYearApproved = (
  year: number,
  plan: StudyPlan,
  status: CourseStatusMap
): boolean => {
  if (year < 1 || year > 6) return false;
  const courses = plan.coursesData[year.toString()];
  if (!courses) return true;
  return courses.every((c) => status[c.id] === "approved");
};

const checkSemesterApproved = (
  year: number,
  semesterNum: "1" | "2",
  plan: StudyPlan,
  status: CourseStatusMap
): boolean => {
  if (year < 1 || year > 6) return false;
  const courses = plan.coursesData[year.toString()];
  if (!courses) return true;

  return courses
    .filter((c) =>
      semesterNum === "1"
        ? isFirstSemester(c.regimen) || c.regimen === "Anual"
        : isSecondSemester(c.regimen) || c.regimen === "Anual"
    )
    .every((c) => status[c.id] === "approved");
};

/**
 * Devuelve la lista de requisitos globales por bloque faltantes para cursar una materia.
 * - No aplica a los planes nuevos 2025 (se rigen por correlativas explícitas y créditos/BUI)
 *   ni a Higiene y Seguridad.
 * - En Computación (Plan 2018), no aplica bloqueo de 1º año para 3º año, y las optativas
 *   requieren hasta 3º año 2º cuatrimestre aprobado.
 */
export const getGlobalBlockMissing = (
  course: Course,
  status: CourseStatusMap,
  plan?: StudyPlan | null
): string[] => {
  if (!plan || plan.year === 2025 || plan.careerId === "higiene") {
    return [];
  }

  let year: number | null = null;
  let regimen = "";

  for (const [yStr, courses] of Object.entries(plan.coursesData)) {
    const found = courses.find((c) => c.id === course.id);
    if (found) {
      year = parseInt(yStr, 10);
      regimen = found.regimen;
      break;
    }
  }

  // Caso especial para optativas (slots u opciones dentro del catálogo)
  if (course.isElectiveSlot || course.electiveGroup) {
    if (plan.careerId === "computacion") {
      if (
        !checkSemesterApproved(3, "1", plan, status) ||
        !checkSemesterApproved(3, "2", plan, status)
      ) {
        return ["Bloque global: 3º Año completo aprobado"];
      }
      return [];
    }

    if (
      !checkYearApproved(1, plan, status) ||
      !checkYearApproved(2, plan, status) ||
      !checkYearApproved(3, plan, status)
    ) {
      return ["Bloque global: 1º, 2º y 3º Año completos aprobados"];
    }
    return [];
  }

  if (!year) return [];

  // 3º AÑO (solo planes 2013; Computación 2018 no tiene esta regla global)
  if (year === 3 && plan.careerId !== "computacion") {
    if (!checkYearApproved(1, plan, status)) {
      return ["Bloque global: 1º Año completo aprobado"];
    }
  }

  // 4º AÑO
  if (year === 4) {
    if (isFirstSemester(regimen) || regimen === "Anual") {
      if (!checkSemesterApproved(2, "1", plan, status)) {
        return ["Bloque global: 2º Año (1º Cuatrimestre) completo aprobado"];
      }
    }
    if (isSecondSemester(regimen)) {
      if (!checkSemesterApproved(2, "2", plan, status)) {
        return ["Bloque global: 2º Año (2º Cuatrimestre) completo aprobado"];
      }
    }
  }

  // 5º AÑO
  if (year === 5) {
    if (isFirstSemester(regimen) || regimen === "Anual") {
      if (!checkSemesterApproved(3, "1", plan, status)) {
        return ["Bloque global: 3º Año (1º Cuatrimestre) completo aprobado"];
      }
    }
    if (isSecondSemester(regimen)) {
      if (!checkSemesterApproved(3, "2", plan, status)) {
        return ["Bloque global: 3º Año (2º Cuatrimestre) completo aprobado"];
      }
    }
  }

  return [];
};

// ================== CHEQUEO DE CORRELATIVAS ==================

/*
  Verifica si se cumplen los requisitos de una materia:
  - Si el primer prereq es 'ALL', exige que todas las demás materias estén aprobadas/regularizadas según checkFn
    (excluyendo la propia materia y la Práctica Profesional Supervisada PPS/PPP para evitar bloqueos circulares).
  - Si la lista está vacía, no hay requisitos.
  - Si es una lista de ids, exige que todas estén aprobadas/regularizadas según checkFn.
*/
export const checkPrerequisites = (
  prereqs: string[],
  checkFn: (id: string, map: CourseStatusMap) => boolean,
  statusMap: CourseStatusMap,
  currentCourseId: string,
  allCourses: Course[]
): boolean => {
  if (!prereqs || prereqs.length === 0) return true;

  if (prereqs[0] === "ALL") {
    const allOtherCourses = allCourses.filter(
      (c) =>
        c.id !== currentCourseId &&
        c.id !== "PPS" &&
        c.id !== "PPP" &&
        c.id !== "PPS001"
    );
    return allOtherCourses.every((c) => checkFn(c.id, statusMap));
  }

  return prereqs.every((prereqId) => checkFn(prereqId, statusMap));
};

// ================== REQUISITOS FALTANTES ==================

/*
  Devuelve un objeto con los nombres de las materias faltantes para cursar o rendir una materia.
  - Si forCursar=true, chequea regularidad, aprobaciones para cursar y reglas de bloque global.
  - Si forCursar=false, chequea solo aprobaciones para rendir.
  - Si la materia requiere 'ALL', devuelve mensaje especial.
*/
export const getMissingPrerequisites = (
  course: Course,
  forCursar: boolean,
  statusMap: CourseStatusMap,
  allCoursesById: Record<string, Course>,
  plan?: StudyPlan | null
): { regular: string[]; approved: string[] } => {
  const missing = { regular: [] as string[], approved: [] as string[] };

  const checkApprovedFunc = (id: string, map: CourseStatusMap) =>
    isApproved(id, map);
  const checkRegularFunc = (id: string, map: CourseStatusMap) =>
    isRegular(id, map);
  const getName = (id: string) => allCoursesById[id]?.name || id;

  if (forCursar) {
    if (course.requiredRegularToCourse.includes("ALL")) {
      const allRegular = checkPrerequisites(
        ["ALL"],
        checkRegularFunc,
        statusMap,
        course.id,
        Object.values(allCoursesById)
      );
      if (!allRegular)
        missing.regular.push("Todas las materias de la carrera (Regularizadas)");
    } else {
      course.requiredRegularToCourse.forEach((id) => {
        if (!checkRegularFunc(id, statusMap)) {
          missing.regular.push(getName(id));
        }
      });
    }

    if (course.requiredApprovedToCourse.includes("ALL")) {
      const allApproved = checkPrerequisites(
        ["ALL"],
        checkApprovedFunc,
        statusMap,
        course.id,
        Object.values(allCoursesById)
      );
      if (!allApproved)
        missing.approved.push("Todas las materias de la carrera (Aprobadas)");
    } else {
      course.requiredApprovedToCourse.forEach((id) => {
        if (!checkApprovedFunc(id, statusMap)) {
          missing.approved.push(getName(id));
        }
      });
    }

    const globalMissing = getGlobalBlockMissing(course, statusMap, plan);
    if (globalMissing.length > 0) {
      missing.approved.push(...globalMissing);
    }
  } else {
    if (course.requiredApprovedToFinal.includes("ALL")) {
      const allApproved = checkPrerequisites(
        ["ALL"],
        checkApprovedFunc,
        statusMap,
        course.id,
        Object.values(allCoursesById)
      );

      if (!allApproved) {
        missing.approved.push(
          "Todas las materias de la carrera (Plan Completo)"
        );
      }
    } else {
      course.requiredApprovedToFinal.forEach((id) => {
        if (!checkApprovedFunc(id, statusMap)) {
          missing.approved.push(getName(id));
        }
      });
    }
  }

  return missing;
};

// ================== MAPA DE DESBLOQUEOS ==================

/*
  Construye un mapa que indica qué materias desbloquea cada materia y bajo qué condición (regular/aprobada).
  Ejemplo: unlocksMap["Álgebra"] = { "Análisis I": Set("para Cursar (Regular)") }
*/

export const buildUnlocksMap = (allCourses: Course[]) => {
  const unlocksMap: Record<string, Record<string, Set<string>>> = {};

  allCourses.forEach((course) => {
    const addUnlock = (prereqId: string, type: string) => {
      if (!unlocksMap[prereqId]) unlocksMap[prereqId] = {};
      if (!unlocksMap[prereqId][course.name])
        unlocksMap[prereqId][course.name] = new Set();
      unlocksMap[prereqId][course.name].add(type);
    };

    if (
      course.requiredRegularToCourse &&
      course.requiredRegularToCourse[0] !== "ALL"
    ) {
      course.requiredRegularToCourse.forEach((id) =>
        addUnlock(id, "para Cursar (Regular)")
      );
    }

    if (
      course.requiredApprovedToCourse &&
      course.requiredApprovedToCourse[0] !== "ALL"
    ) {
      course.requiredApprovedToCourse.forEach((id) =>
        addUnlock(id, "para Cursar (Aprobada)")
      );
    }

    if (
      course.requiredApprovedToFinal &&
      course.requiredApprovedToFinal[0] !== "ALL"
    ) {
      course.requiredApprovedToFinal.forEach((id) =>
        addUnlock(id, "para Rendir")
      );
    }
  });

  return unlocksMap;
};

// ================== RECORRIDO DE CORRELATIVAS ==================

/*
  Devuelve el conjunto de todas las correlativas (directas e indirectas) de una materia.
  No incluye la materia original ni repite ids.
*/

export const getAllPrerequisites = (
  courseId: string,
  allCoursesById: Record<string, Course>
): Set<string> => {
  const prereqs = new Set<string>();
  const visited = new Set<string>();

  const traverse = (currentId: string) => {
    if (visited.has(currentId)) return;
    visited.add(currentId);

    const course = allCoursesById[currentId];
    if (!course) return;

    const directPrereqs = [
      ...(course.requiredRegularToCourse &&
      course.requiredRegularToCourse[0] !== "ALL"
        ? course.requiredRegularToCourse
        : []),
      ...(course.requiredApprovedToCourse &&
      course.requiredApprovedToCourse[0] !== "ALL"
        ? course.requiredApprovedToCourse
        : []),
      ...(course.requiredApprovedToFinal &&
      course.requiredApprovedToFinal[0] !== "ALL"
        ? course.requiredApprovedToFinal
        : []),
    ];

    directPrereqs.forEach((id) => {
      prereqs.add(id);
      traverse(id);
    });
  };

  traverse(courseId);
  return prereqs;
};

// ================== CRITICIDAD ==================

/*
  Devuelve la cantidad de materias que dependen DIRECTAMENTE de la materia dada como correlativa.
  No cuenta dependencias indirectas para evitar sobrevalorar materias introductorias.
*/

export const calculateCriticality = (
  courseId: string,
  allCourses: Course[]
): number => {
  let directUnlockCount = 0;

  allCourses.forEach((c) => {
    const isDirectPrereq =
      (c.requiredRegularToCourse &&
        c.requiredRegularToCourse.includes(courseId)) ||
      (c.requiredApprovedToCourse &&
        c.requiredApprovedToCourse.includes(courseId)) ||
      (c.requiredApprovedToFinal &&
        c.requiredApprovedToFinal.includes(courseId) &&
        c.requiredApprovedToFinal[0] !== "ALL");

    if (isDirectPrereq) {
      directUnlockCount++;
    }
  });

  return directUnlockCount;
};
