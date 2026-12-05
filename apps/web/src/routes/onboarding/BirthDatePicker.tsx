import { ageOn, AGE_MAX, AGE_MIN, daysInMonth, formatMonth, type LocalDate } from '@enlune/core';
import { Stepper } from '@/components/pickers/Stepper';
import { YearWheel } from '@/components/pickers/YearWheel';
import c from './onboarding.module.css';

const pad = (n: number) => String(n).padStart(2, '0');
const monthName = (month: number) => formatMonth(2000, month - 1).split(' ')[0] ?? '';

/**
 * Birth date as a scrolling year row plus day and month steppers. Changing the month or year
 * keeps the day inside the new month; a live line shows the resulting age.
 */
export function BirthDatePicker({
  value,
  onChange,
  today,
}: {
  value: LocalDate;
  onChange: (value: LocalDate) => void;
  today: LocalDate;
}) {
  const [year = 2000, month = 1, day = 1] = value.split('-').map(Number);
  const todayYear = Number(today.slice(0, 4));
  const emit = (y: number, m: number, d: number) =>
    onChange(`${y}-${pad(m)}-${pad(Math.min(d, daysInMonth(y, m - 1)))}`);

  return (
    <div className={c.birth}>
      <div className={c.yearCard}>
        <p className={c.yearTitle}>Year</p>
        <YearWheel
          label="Birth year"
          value={year}
          min={todayYear - AGE_MAX - 1}
          max={todayYear - AGE_MIN}
          onChange={(y) => emit(y, month, day)}
        />
      </div>
      <Stepper
        compact
        title="Day"
        description="Day of the month"
        value={day}
        min={1}
        max={daysInMonth(year, month - 1)}
        unit=""
        onChange={(d) => emit(year, month, d)}
      />
      <Stepper
        compact
        title="Month"
        description={monthName(month)}
        value={month}
        min={1}
        max={12}
        unit=""
        onChange={(m) => emit(year, m, day)}
      />
      <p className={c.age} aria-live="polite">
        You are {ageOn(value, today)} years old
      </p>
    </div>
  );
}
