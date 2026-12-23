import { Pipe, PipeTransform } from '@angular/core';

const MONTHS_SHORT: readonly string[] = [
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

/**
 * Formats ISO/datetime-local strings into a clean readable representation: "17 Aug 1995, 09:30".
 */
@Pipe({
  name: 'dateDisplay',
  standalone: true,
})
export class DateDisplayPipe implements PipeTransform {
  transform(value: string | null | undefined, includeTime = true): string {
    if (!value) {
      return '-';
    }

    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      return value;
    }

    const day = parsed.getDate().toString().padStart(2, '0');
    const month = MONTHS_SHORT[parsed.getMonth()];
    const year = parsed.getFullYear();

    if (!includeTime) {
      return `${day} ${month} ${year}`;
    }

    const hours = parsed.getHours().toString().padStart(2, '0');
    const minutes = parsed.getMinutes().toString().padStart(2, '0');
    return `${day} ${month} ${year}, ${hours}:${minutes}`;
  }
}
