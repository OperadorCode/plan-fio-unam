// ================== FECHAS DE MESAS DE EXAMEN ==================
// Fuente de turnos oficiales para el planificador académico.
// Si las fechas oficiales vencen, el usuario puede crear sus propios turnos locales desde la interfaz.

import type { ExamDate } from "../../schemas/calendarSchemas";

const exams2026: ExamDate[] = [
  {
    id: "feb-1-26",
    name: "1º Turno Febrero",
    start: "2026-02-09",
    end: "2026-02-13",
    displayDates: "09/02 al 13/02",
  },
  {
    id: "feb-2-26",
    name: "2º Turno Febrero",
    start: "2026-02-23",
    end: "2026-02-27",
    displayDates: "23/02 al 27/02",
  },
  {
    id: "mar-26",
    name: "9º Turno Marzo 2026",
    start: "2026-03-09",
    end: "2026-03-13",
    displayDates: "09/03 al 13/03",
  },
  {
    id: "abr-26",
    name: "1º Turno Abril",
    start: "2026-04-06",
    end: "2026-04-10",
    displayDates: "06/04 al 10/04",
  },
  {
    id: "jul-1-26",
    name: "2º Turno Julio",
    start: "2026-07-27",
    end: "2026-07-31",
    displayDates: "27/07 al 31/07",
  },
  {
    id: "ago-26",
    name: "3º Turno Agosto",
    start: "2026-08-10",
    end: "2026-08-14",
    displayDates: "10/08 al 14/08",
  },
  {
    id: "sep-26",
    name: "4º Turno Septiembre",
    start: "2026-09-28",
    end: "2026-10-02",
    displayDates: "28/09 al 02/10",
  },
  {
    id: "dic-1-26",
    name: "5º Turno Diciembre",
    start: "2026-12-07",
    end: "2026-12-11",
    displayDates: "07/12 al 11/12",
  },
  {
    id: "dic-2-26",
    name: "6º Turno Diciembre",
    start: "2026-12-14",
    end: "2026-12-18",
    displayDates: "14/12 al 18/12",
  },
];

const exams2027: ExamDate[] = [
  {
    id: "feb-1-27",
    name: "7º Turno Febrero 2027",
    start: "2027-02-10",
    end: "2027-02-12",
    displayDates: "10/02 al 12/02",
  },
  {
    id: "feb-2-27",
    name: "8º Turno Febrero 2027",
    start: "2027-02-22",
    end: "2027-02-26",
    displayDates: "22/02 al 26/02",
  },
  {
    id: "mar-27",
    name: "9º Turno Marzo 2027",
    start: "2027-03-08",
    end: "2027-03-12",
    displayDates: "08/03 al 12/03",
  },
];

export const examDates: ExamDate[] = [...exams2026, ...exams2027];
