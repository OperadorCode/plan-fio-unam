import { useMemo } from "react";
import type { Course, StudyPlan } from "../types";

export interface OriginCourseMeta {
  name: string;
  year: string;
  regimen: string;
  hours: number;
}

export interface TargetCourseMeta {
  name: string;
  regimen: string;
  block: string;
}

export const useCareerMetadata = (
  originPlan?: StudyPlan | null,
  targetPlan?: StudyPlan | null
) => {
  const originCourseMeta = useMemo(() => {
    const meta: Record<string, OriginCourseMeta> = {};
    if (originPlan) {
      Object.entries(originPlan.coursesData).forEach(([year, courses]) => {
        courses.forEach((c: Course) => {
          meta[c.id] = {
            name: c.name,
            year,
            regimen: c.regimen,
            hours: typeof c.hours === "number" ? c.hours : 0,
          };
        });
      });
    }
    return meta;
  }, [originPlan]);

  const targetCourseMeta = useMemo(() => {
    const meta: Record<string, TargetCourseMeta> = {};
    if (targetPlan) {
      Object.entries(targetPlan.coursesData).forEach(([, courses]) => {
        courses.forEach((c: Course) => {
          meta[c.id] = {
            name: c.name,
            regimen: c.regimen,
            block: c.block || "",
          };
        });
      });
    }
    return meta;
  }, [targetPlan]);

  return { originCourseMeta, targetCourseMeta };
};
