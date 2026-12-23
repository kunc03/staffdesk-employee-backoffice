import { DestroyRef } from '@angular/core';

export const MONTHS_SHORT: readonly string[] = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function padTwo(value: number): string {
  return value.toString().padStart(2, '0');
}

export function formatIsoDateTime(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
): string {
  return `${year}-${padTwo(month)}-${padTwo(day)}T${padTwo(hour)}:${padTwo(minute)}`;
}

export function formatLocalDateTime(date: Date): string {
  return formatIsoDateTime(
    date.getFullYear(),
    date.getMonth() + 1,
    date.getDate(),
    date.getHours(),
    date.getMinutes(),
  );
}

export function parseLocalDateTime(value: string | null | undefined): Date | null {
  if (!value) {
    return null;
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value.trim());
  if (match) {
    const [, y, m, d, h, min] = match;
    return new Date(Number(y), Number(m) - 1, Number(d), Number(h), Number(min));
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function normalizeDateTimeLocal(value: string): string {
  if (!value) {
    return '';
  }
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value)) {
    return value.slice(0, 16);
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : formatLocalDateTime(parsed);
}

export function toStatusBadgeClass(status: string): string {
  return `status-${status.toLowerCase().replace(/\s+/g, '-')}`;
}

export function scheduleSimulatedAction(
  delayMs: number,
  destroyRef: DestroyRef,
  fn: () => void,
): void {
  if (delayMs <= 0) {
    fn();
    return;
  }
  const timerId = setTimeout(fn, delayMs);
  destroyRef.onDestroy(() => clearTimeout(timerId));
}
