import { memo } from "react";
import {
  CALENDAR_EVENT_STYLES,
  type EventType,
} from "../../data/calendar/calendarConfig";

interface CalendarLegendProps {
  visibleTypes: Record<string, boolean>;
  onToggleType: (type: string) => void;
}

const LEGEND_ORDER: EventType[] = [
  "academic",
  "exam",
  "holiday",
  "special",
  "personal",
];

export const CalendarLegend = memo(
  ({ visibleTypes, onToggleType }: CalendarLegendProps) => {
    return (
      <div className="px-4 pb-4 flex flex-wrap justify-center gap-2 sm:gap-3 border-b border-gray-100 dark:border-gray-700">
        {LEGEND_ORDER.map((k) => {
          const isVisible = visibleTypes[k];
          const style = CALENDAR_EVENT_STYLES[k];
          return (
            <button
              key={k}
              onClick={() => onToggleType(k)}
              aria-pressed={isVisible}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full transition-all duration-200 border ${
                isVisible
                  ? "bg-gray-100 dark:bg-gray-700/80 border-gray-200 dark:border-gray-600 opacity-100"
                  : "bg-transparent border-transparent opacity-45 grayscale hover:opacity-70"
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${style.dot}`}></span>
              <span className="text-[11px] text-gray-700 dark:text-gray-200 font-medium">
                {style.legendLabel}
              </span>
            </button>
          );
        })}
      </div>
    );
  }
);
