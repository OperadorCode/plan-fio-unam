import { memo } from "react";
import type { UnifiedEvent } from "../../hooks/useCalendarEvents";
import { CALENDAR_EVENT_STYLES } from "../../data/calendar/calendarConfig";
import { useCalendarMatrix } from "../../hooks/useCalendarMatrix";

interface CalendarGridProps {
  year: number;
  month: number;
  selectedDate: Date;
  events: UnifiedEvent[];
  visibleTypes: Record<string, boolean>;
  onSelectDate: (date: Date) => void;
}

export const CalendarGrid = memo(
  ({
    year,
    month,
    selectedDate,
    events,
    visibleTypes,
    onSelectDate,
  }: CalendarGridProps) => {
    const { cells, totalRows, daysOfWeek } = useCalendarMatrix(
      year,
      month,
      events,
      selectedDate,
      visibleTypes
    );

    return (
      <div className="h-full flex flex-col">
        <div className="grid grid-cols-7 border-b border-gray-200 dark:border-gray-700">
          {daysOfWeek.map((d) => (
            <div
              key={d}
              className="py-2 text-center text-xs font-bold text-gray-400 uppercase tracking-wider bg-gray-50 dark:bg-gray-800"
            >
              {d}
            </div>
          ))}
        </div>
        <div
          className="flex-grow grid grid-cols-7"
          style={{
            gridTemplateRows: `repeat(${totalRows}, minmax(0, 1fr))`,
          }}
        >
          {cells.map((cell) => {
            if (cell.type === "empty") {
              return (
                <div
                  key={cell.id}
                  className="bg-gray-50/30 dark:bg-gray-800/30 border-b border-r border-gray-100 dark:border-gray-700/50"
                ></div>
              );
            }
            let bgClass =
              "bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700";
            if (cell.isSelected) bgClass = "bg-blue-50 dark:bg-blue-900/10";

            const dayEvents = cell.events || [];

            return (
              <div
                key={cell.id}
                onClick={() => cell.dateObj && onSelectDate(cell.dateObj)}
                className={`
                  relative p-1 sm:p-1.5 border-b border-r border-gray-100 dark:border-gray-700/50 cursor-pointer transition-colors flex flex-col gap-1
                  ${bgClass}
                  ${
                    cell.isSelected
                      ? "ring-2 ring-inset ring-blue-500 z-10"
                      : ""
                  }
                `}
              >
                <div className="flex justify-center sm:justify-between items-start">
                  <span
                    className={`
                        w-6 h-6 flex items-center justify-center rounded-full text-xs font-medium
                        ${
                          cell.isToday
                            ? "bg-blue-600 text-white shadow-sm"
                            : "text-gray-700 dark:text-gray-300"
                        }
                    `}
                  >
                    {cell.dayNumber}
                  </span>
                </div>

                {/* Vista móvil: indicadores limpios por color */}
                {dayEvents.length > 0 && (
                  <div className="sm:hidden flex flex-wrap items-center justify-center gap-1 mt-auto pb-0.5">
                    {dayEvents.slice(0, 4).map((event, idx) => (
                      <span
                        key={`${event.date}-dot-${idx}`}
                        className={`w-1.5 h-1.5 rounded-full ${CALENDAR_EVENT_STYLES[event.type].dot}`}
                        title={event.description}
                      />
                    ))}
                    {dayEvents.length > 4 && (
                      <span className="text-[8px] font-bold text-gray-400 leading-none">
                        +{dayEvents.length - 4}
                      </span>
                    )}
                  </div>
                )}

                {/* Vista tablet/escritorio: etiquetas legibles */}
                <div className="hidden sm:flex flex-grow overflow-hidden flex-col gap-0.5">
                  {dayEvents.slice(0, 3).map((event, idx) => (
                    <div
                      key={`${event.date}-${idx}`}
                      className={`
                        px-1.5 py-0.5 rounded text-[10px] truncate font-medium leading-tight
                        ${CALENDAR_EVENT_STYLES[event.type].badge}
                      `}
                      title={event.description}
                    >
                      {event.description}
                    </div>
                  ))}
                  {dayEvents.length > 3 && (
                    <div className="text-[9px] font-semibold text-gray-400 dark:text-gray-500 px-1">
                      +{dayEvents.length - 3} más
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }
);
