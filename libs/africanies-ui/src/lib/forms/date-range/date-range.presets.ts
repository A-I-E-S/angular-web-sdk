/** Inclusive shortcuts shown in the date-range panel. */
export type DateRangePresetId =
  | 'last7Days'
  | 'thisMonth'
  | 'thisYear'
  | `month-${string}`;

/** One shortcut and the inclusive range it applies. */
export interface DateRangePreset {
  id: DateRangePresetId;
  label: string;
  start: string;
  end: string;
  /** True when the span falls outside the field min/max. */
  disabled: boolean;
}

/** Visible names for the three shortcuts. */
export interface DateRangePresetLabels {
  last7Days: string;
  thisMonth: string;
  thisYear: string;
}

/**
 * Last 7 days includes today. This month and this year are the full calendar
 * spans, so a closed field can still read as that month or year.
 * @param today - Calendar day the shortcuts are measured from.
 * @param labels - Visible names for the three shortcuts.
 * @param bounds - Optional inclusive min and max (`YYYY-MM-DD`).
 * @param bounds.min - Earliest allowed start. A shortcut that begins earlier is disabled.
 * @param bounds.max - Latest allowed end. A shortcut that ends later is disabled.
 * @returns The three shortcuts, with any span outside the bounds disabled.
 */
export function buildDateRangePresets(
  today: Date,
  labels: DateRangePresetLabels,
  bounds?: { min?: string; max?: string },
): DateRangePreset[] {
  const day = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const last7Start = new Date(day);
  last7Start.setDate(day.getDate() - 6);
  const monthStart = new Date(day.getFullYear(), day.getMonth(), 1);
  const monthEnd = new Date(day.getFullYear(), day.getMonth() + 1, 0);
  const year = day.getFullYear();

  const spans: Omit<DateRangePreset, 'disabled'>[] = [
    {
      id: 'last7Days',
      label: labels.last7Days,
      start: toIsoDate(last7Start),
      end: toIsoDate(day),
    },
    {
      id: 'thisMonth',
      label: labels.thisMonth,
      start: toIsoDate(monthStart),
      end: toIsoDate(monthEnd),
    },
    {
      id: 'thisYear',
      label: labels.thisYear,
      start: `${year}-01-01`,
      end: `${year}-12-31`,
    },
  ];

  return spans.map((preset) => ({
    ...preset,
    disabled: !fitsBounds(preset.start, preset.end, bounds?.min, bounds?.max),
  }));
}

/**
 * Twelve calendar months for one year (1st through last day, inclusive).
 * Labels use the short month name for `locale` when provided.
 */
export function buildCalendarMonthPresets(
  year: number,
  locale?: string,
  bounds?: { min?: string; max?: string },
): DateRangePreset[] {
  if (!Number.isInteger(year) || year < 1) {
    return [];
  }
  const loc = locale?.trim() || undefined;
  const presets: DateRangePreset[] = [];
  for (let month = 1; month <= 12; month++) {
    const start = `${year}-${pad2(month)}-01`;
    const lastDay = new Date(year, month, 0).getDate();
    const end = `${year}-${pad2(month)}-${pad2(lastDay)}`;
    const label = new Date(year, month - 1, 1).toLocaleString(loc, {
      month: 'short',
    });
    presets.push({
      id: `month-${pad2(month)}`,
      label,
      start,
      end,
      disabled: !fitsBounds(start, end, bounds?.min, bounds?.max),
    });
  }
  return presets;
}

/** Year used for calendar-month shortcuts (from start date or today). */
export function calendarMonthPresetYear(
  start: string | null | undefined,
  today = new Date(),
): number {
  if (start && /^\d{4}-\d{2}-\d{2}$/.test(start)) {
    return Number(start.slice(0, 4));
  }
  return today.getFullYear();
}

function fitsBounds(
  start: string,
  end: string,
  min?: string,
  max?: string,
): boolean {
  if (min && start < min) {
    return false;
  }
  if (max && end > max) {
    return false;
  }
  return true;
}

function toIsoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}
