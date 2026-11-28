// -----------------------------------------------------------------------------
// Estado global y lógica central del planificador académico FIO (Zustand)
// -----------------------------------------------------------------------------
//
// Soporta perfiles independientes por plan de estudio (planProfiles) para que
// cambiar de carrera o alternar entre Plan 2013 y Plan 2025 nunca destruya
// el progreso guardado del estudiante, además de turnos de examen personalizados.
// -----------------------------------------------------------------------------

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { CourseStatusMap, CourseStatus, StudyPlan } from "../types";
import type { ExamDate } from "../schemas/calendarSchemas";
import {
  DEFAULT_PLAN_BY_CAREER,
  PLAN_METADATA,
} from "../data/careers/metadata";
import { getCachedStudyPlan } from "../data/careers/planLoader";
import { validateCourseStatus } from "../utils/academicValidation";

export interface PlanProfile {
  courseStatus: CourseStatusMap;
  examPlan: Record<string, string[]>;
  selectedElectives: Record<string, string>;
}

interface AppState {
  careerId: string;
  activePlanId: string;
  courseStatus: CourseStatusMap;
  examPlan: Record<string, string[]>;
  calendarEvents: Record<string, string[]>;
  selectedElectives: Record<string, string>;
  planProfiles: Record<string, PlanProfile>;
  customExamTurns: ExamDate[];

  setCareer: (id: string) => void;
  setActivePlan: (planId: string) => void;
  migrateToPlan: (
    targetPlanId: string,
    approvedCourses: string[],
    regularCourses?: string[],
    targetPlanOverride?: StudyPlan
  ) => void;
  updateStatus: (
    courseId: string,
    status: CourseStatus,
    planOverride?: StudyPlan
  ) => void;
  approveYearCourses: (courseIds: string[], planOverride?: StudyPlan) => void;
  selectElective: (
    slotId: string,
    optionId: string,
    planOverride?: StudyPlan
  ) => void;
  addExamToPlan: (periodId: string, courseId: string) => void;
  removeExamFromPlan: (periodId: string, courseId: string) => void;
  addCalendarEvent: (dateKey: string, text: string) => void;
  removeCalendarEvent: (dateKey: string, index: number) => void;
  addCustomExamTurn: (turn: ExamDate) => void;
  removeCustomExamTurn: (turnId: string) => void;

  resetProgress: () => void;
  loadBackup: (
    data: {
      careerId: string;
      activePlanId?: string;
      courseStatus: CourseStatusMap;
      selectedElectives?: Record<string, string>;
      examPlan?: Record<string, string[]>;
      calendarEvents?: Record<string, string[]>;
      planProfiles?: Record<string, PlanProfile>;
      customExamTurns?: ExamDate[];
    },
    targetPlanOverride?: StudyPlan | null
  ) => void;
}

const extractCurrentProfile = (state: AppState): PlanProfile => ({
  courseStatus: state.courseStatus,
  examPlan: state.examPlan,
  selectedElectives: state.selectedElectives,
});

const emptyProfile = (): PlanProfile => ({
  courseStatus: {},
  examPlan: {},
  selectedElectives: {},
});

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      careerId: "civil",
      activePlanId: "civil-2025",
      courseStatus: {},
      examPlan: {},
      calendarEvents: {},
      selectedElectives: {},
      planProfiles: {},
      customExamTurns: [],

      setCareer: (careerId) => {
        const defaultPlanId =
          DEFAULT_PLAN_BY_CAREER[careerId] || `${careerId}-2025`;

        set((state) => {
          const updatedProfiles = {
            ...state.planProfiles,
            [state.activePlanId]: extractCurrentProfile(state),
          };
          const targetProfile =
            updatedProfiles[defaultPlanId] || emptyProfile();

          return {
            careerId,
            activePlanId: defaultPlanId,
            courseStatus: targetProfile.courseStatus,
            examPlan: targetProfile.examPlan,
            selectedElectives: targetProfile.selectedElectives,
            planProfiles: updatedProfiles,
          };
        });
      },

      setActivePlan: (planId) => {
        if (!PLAN_METADATA[planId]) {
          if (import.meta.env.DEV) {
            console.warn(`[Store] Plan "${planId}" no existe en PLAN_METADATA`);
          }
          return;
        }
        set((state) => {
          if (state.activePlanId === planId) return state;

          const updatedProfiles = {
            ...state.planProfiles,
            [state.activePlanId]: extractCurrentProfile(state),
          };
          const targetProfile = updatedProfiles[planId] || emptyProfile();

          return {
            activePlanId: planId,
            courseStatus: targetProfile.courseStatus,
            examPlan: targetProfile.examPlan,
            selectedElectives: targetProfile.selectedElectives,
            planProfiles: updatedProfiles,
          };
        });
      },

      migrateToPlan: (
        targetPlanId,
        approvedCourses,
        regularCourses = [],
        targetPlanOverride
      ) => {
        set((state) => {
          const newStatus: CourseStatusMap = {};
          approvedCourses.forEach((courseId) => {
            newStatus[courseId] = "approved";
          });
          regularCourses.forEach((courseId) => {
            if (!newStatus[courseId]) {
              newStatus[courseId] = "regular";
            }
          });

          const targetPlan =
            targetPlanOverride || getCachedStudyPlan(targetPlanId);
          const validated = targetPlan
            ? validateCourseStatus(newStatus, targetPlan, {}, {})
            : { courseStatus: newStatus, examPlan: {} };

          const newTargetProfile: PlanProfile = {
            courseStatus: validated.courseStatus,
            examPlan: {},
            selectedElectives: {},
          };

          const updatedProfiles = {
            ...state.planProfiles,
            [state.activePlanId]: extractCurrentProfile(state),
            [targetPlanId]: newTargetProfile,
          };

          return {
            activePlanId: targetPlanId,
            courseStatus: validated.courseStatus,
            examPlan: {},
            selectedElectives: {},
            planProfiles: updatedProfiles,
          };
        });
      },

      addCalendarEvent: (dateKey, text) => {
        set((state) => {
          const trimmed = text.trim();
          if (!trimmed) return state;
          const currentEvents = state.calendarEvents[dateKey] || [];
          return {
            calendarEvents: {
              ...state.calendarEvents,
              [dateKey]: [...currentEvents, trimmed],
            },
          };
        });
      },

      removeCalendarEvent: (dateKey, index) => {
        set((state) => {
          const currentEvents = state.calendarEvents[dateKey];
          if (!currentEvents) return state;
          const newEvents = [...currentEvents];
          newEvents.splice(index, 1);
          const newCalendarEvents = { ...state.calendarEvents };
          if (newEvents.length === 0) delete newCalendarEvents[dateKey];
          else newCalendarEvents[dateKey] = newEvents;
          return { calendarEvents: newCalendarEvents };
        });
      },

      addCustomExamTurn: (turn) => {
        set((state) => {
          if (state.customExamTurns.some((t) => t.id === turn.id)) return state;
          const updated = [...state.customExamTurns, turn].sort((a, b) =>
            a.start.localeCompare(b.start)
          );
          return { customExamTurns: updated };
        });
      },

      removeCustomExamTurn: (turnId) => {
        set((state) => {
          const updatedTurns = state.customExamTurns.filter(
            (t) => t.id !== turnId
          );
          const newExamPlan = { ...state.examPlan };
          delete newExamPlan[turnId];

          const updatedProfiles = { ...state.planProfiles };
          Object.keys(updatedProfiles).forEach((pid) => {
            if (updatedProfiles[pid]?.examPlan?.[turnId]) {
              const pExam = { ...updatedProfiles[pid].examPlan };
              delete pExam[turnId];
              updatedProfiles[pid] = {
                ...updatedProfiles[pid],
                examPlan: pExam,
              };
            }
          });
          if (updatedProfiles[state.activePlanId]) {
            updatedProfiles[state.activePlanId] = {
              ...extractCurrentProfile(state),
              examPlan: newExamPlan,
            };
          }

          return {
            customExamTurns: updatedTurns,
            examPlan: newExamPlan,
            planProfiles: updatedProfiles,
          };
        });
      },

      addExamToPlan: (periodId, courseId) => {
        set((state) => {
          const periodList = state.examPlan[periodId] || [];
          if (periodList.includes(courseId)) return state;
          const newExamPlan = {
            ...state.examPlan,
            [periodId]: [...periodList, courseId],
          };
          return {
            examPlan: newExamPlan,
            planProfiles: {
              ...state.planProfiles,
              [state.activePlanId]: {
                ...extractCurrentProfile(state),
                examPlan: newExamPlan,
              },
            },
          };
        });
      },

      removeExamFromPlan: (periodId, courseId) => {
        set((state) => {
          const periodList = state.examPlan[periodId] || [];
          const newExamPlan = {
            ...state.examPlan,
            [periodId]: periodList.filter((id) => id !== courseId),
          };
          return {
            examPlan: newExamPlan,
            planProfiles: {
              ...state.planProfiles,
              [state.activePlanId]: {
                ...extractCurrentProfile(state),
                examPlan: newExamPlan,
              },
            },
          };
        });
      },

      selectElective: (slotId, optionId, planOverride) => {
        set((state) => {
          const newElectives = { ...state.selectedElectives };
          if (optionId) {
            newElectives[slotId] = optionId;
          } else {
            delete newElectives[slotId];
          }

          const tempStatus = { ...state.courseStatus };
          delete tempStatus[slotId];

          const currentPlan =
            planOverride ||
            getCachedStudyPlan(state.activePlanId, state.careerId);

          if (!currentPlan) {
            return {
              selectedElectives: newElectives,
              courseStatus: tempStatus,
              planProfiles: {
                ...state.planProfiles,
                [state.activePlanId]: {
                  ...extractCurrentProfile(state),
                  selectedElectives: newElectives,
                  courseStatus: tempStatus,
                },
              },
            };
          }

          const validatedState = validateCourseStatus(
            tempStatus,
            currentPlan,
            newElectives,
            state.examPlan
          );

          return {
            selectedElectives: newElectives,
            ...validatedState,
            planProfiles: {
              ...state.planProfiles,
              [state.activePlanId]: {
                ...extractCurrentProfile(state),
                selectedElectives: newElectives,
                courseStatus: validatedState.courseStatus,
                examPlan: validatedState.examPlan,
              },
            },
          };
        });
      },

      updateStatus: (courseId, newStatus, planOverride) => {
        set((state) => {
          const tempStatus = { ...state.courseStatus };
          if (newStatus === "pending") {
            delete tempStatus[courseId];
          } else {
            tempStatus[courseId] = newStatus;
          }

          const currentPlan =
            planOverride ||
            getCachedStudyPlan(state.activePlanId, state.careerId);

          if (!currentPlan) {
            return {
              courseStatus: tempStatus,
              planProfiles: {
                ...state.planProfiles,
                [state.activePlanId]: {
                  ...extractCurrentProfile(state),
                  courseStatus: tempStatus,
                },
              },
            };
          }

          const validatedState = validateCourseStatus(
            tempStatus,
            currentPlan,
            state.selectedElectives,
            state.examPlan
          );

          return {
            ...validatedState,
            planProfiles: {
              ...state.planProfiles,
              [state.activePlanId]: {
                ...extractCurrentProfile(state),
                courseStatus: validatedState.courseStatus,
                examPlan: validatedState.examPlan,
              },
            },
          };
        });
      },

      approveYearCourses: (courseIds, planOverride) => {
        set((state) => {
          const tempStatus = { ...state.courseStatus };
          courseIds.forEach((id) => {
            tempStatus[id] = "approved";
          });

          const currentPlan =
            planOverride ||
            getCachedStudyPlan(state.activePlanId, state.careerId);

          if (!currentPlan) return state;

          const validatedState = validateCourseStatus(
            tempStatus,
            currentPlan,
            state.selectedElectives,
            state.examPlan
          );

          return {
            ...validatedState,
            planProfiles: {
              ...state.planProfiles,
              [state.activePlanId]: {
                ...extractCurrentProfile(state),
                courseStatus: validatedState.courseStatus,
                examPlan: validatedState.examPlan,
              },
            },
          };
        });
      },

      resetProgress: () => {
        set((state) => {
          const updatedProfiles = { ...state.planProfiles };
          delete updatedProfiles[state.activePlanId];
          return {
            courseStatus: {},
            examPlan: {},
            selectedElectives: {},
            planProfiles: updatedProfiles,
            careerId: state.careerId,
          };
        });
      },

      loadBackup: (data, targetPlanOverride) => {
        set((state) => {
          const activePlanId =
            data.activePlanId ||
            DEFAULT_PLAN_BY_CAREER[data.careerId] ||
            `${data.careerId}-2025`;

          const selectedElectives = data.selectedElectives || {};
          let examPlan = data.examPlan || {};
          let courseStatus = data.courseStatus;

          const targetPlan =
            targetPlanOverride || getCachedStudyPlan(activePlanId, data.careerId);

          if (targetPlan) {
            const validated = validateCourseStatus(
              courseStatus,
              targetPlan,
              selectedElectives,
              examPlan
            );
            courseStatus = validated.courseStatus;
            examPlan = validated.examPlan;
          }

          const loadedProfile: PlanProfile = {
            courseStatus,
            selectedElectives,
            examPlan,
          };

          const sanitizedIncomingProfiles: Record<string, PlanProfile> = {};
          if (data.planProfiles) {
            Object.entries(data.planProfiles).forEach(([pid, prof]) => {
              if (!PLAN_METADATA[pid]) return;
              const cachedPlan = getCachedStudyPlan(pid);
              if (cachedPlan) {
                const val = validateCourseStatus(
                  prof.courseStatus || {},
                  cachedPlan,
                  prof.selectedElectives || {},
                  prof.examPlan || {}
                );
                sanitizedIncomingProfiles[pid] = {
                  courseStatus: val.courseStatus,
                  examPlan: val.examPlan,
                  selectedElectives: prof.selectedElectives || {},
                };
              } else {
                sanitizedIncomingProfiles[pid] = {
                  courseStatus: prof.courseStatus || {},
                  examPlan: prof.examPlan || {},
                  selectedElectives: prof.selectedElectives || {},
                };
              }
            });
          }

          return {
            careerId: data.careerId,
            activePlanId,
            courseStatus,
            selectedElectives,
            examPlan,
            calendarEvents: data.calendarEvents || {},
            customExamTurns: data.customExamTurns || state.customExamTurns,
            planProfiles: {
              ...state.planProfiles,
              ...sanitizedIncomingProfiles,
              [activePlanId]: loadedProfile,
            },
          };
        });
      },
    }),
    {
      name: "planificador-storage",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        careerId: state.careerId,
        activePlanId: state.activePlanId,
        courseStatus: state.courseStatus,
        examPlan: state.examPlan,
        calendarEvents: state.calendarEvents,
        selectedElectives: state.selectedElectives,
        planProfiles: state.planProfiles,
        customExamTurns: state.customExamTurns,
      }),
    }
  )
);
