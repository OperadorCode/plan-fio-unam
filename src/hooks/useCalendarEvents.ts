/**
 * Hook personalizado para la gestión y unificación de eventos del calendario.
 *
 * Centraliza y normaliza datos provenientes de múltiples fuentes: eventos generales,
 * fechas de exámenes oficiales, turnos personalizados creados por el estudiante y notas personales.
 */

import { useMemo } from "react";
import { useAppStore } from "../store/useAppStore";
import { generalEvents } from "../data/calendar/calendarConfig";
import type { EventType } from "../data/calendar/calendarConfig";
import { examDates } from "../data/calendar/examDates";
import { getCriticalDates } from "../utils/transitionAnalysis";
import { TRANSITION_METADATA } from "../data/careers/metadata";

export interface UnifiedEvent {
  date: string;
  description: string;
  type: EventType | "personal";
  originalIndex?: number;
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export const useCalendarEvents = () => {
  const careerId = useAppStore((s) => s.careerId);
  const personalEventsStore = useAppStore((s) => s.calendarEvents);
  const customExamTurns = useAppStore((s) => s.customExamTurns);
  const hasTransition = Boolean(TRANSITION_METADATA[careerId]);

  const unifiedEvents = useMemo(() => {
    const events: UnifiedEvent[] = [];

    generalEvents.forEach((rawEv) => {
      if (ISO_DATE_RE.test(rawEv.date) && rawEv.description.trim()) {
        events.push({
          date: rawEv.date,
          description: rawEv.description,
          type: rawEv.type,
        });
      }
    });

    const allExams = [...examDates, ...customExamTurns];
    allExams.forEach((exam) => {
      if (
        !ISO_DATE_RE.test(exam.start) ||
        !ISO_DATE_RE.test(exam.end) ||
        exam.start > exam.end
      ) {
        return;
      }
      const start = new Date(exam.start + "T12:00:00");
      const end = new Date(exam.end + "T12:00:00");

      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, "0");
        const day = String(d.getDate()).padStart(2, "0");
        events.push({
          date: `${y}-${m}-${day}`,
          description: exam.name,
          type: "exam",
        });
      }
    });

    if (personalEventsStore) {
      Object.entries(personalEventsStore).forEach(([dateKey, notes]) => {
        if (!ISO_DATE_RE.test(dateKey) || !Array.isArray(notes)) return;

        notes.forEach((note, index) => {
          if (typeof note === "string" && note.trim().length > 0) {
            events.push({
              date: dateKey,
              description: note,
              type: "personal",
              originalIndex: index,
            });
          }
        });
      });
    }

    if (hasTransition) {
      const transitionDates = getCriticalDates();
      transitionDates.forEach((d) => {
        if ((d.type === "start" || d.type === "end") && d.dateString) {
          const [day, month, year] = d.dateString.split("/");
          const isoDate = `${year}-${month}-${day}`;
          events.push({
            date: isoDate,
            description: d.label,
            type: "academic",
          });
        }
      });
    }

    return events;
  }, [personalEventsStore, customExamTurns, hasTransition]);

  return unifiedEvents;
};
