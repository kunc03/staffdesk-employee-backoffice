import { Pipe, PipeTransform } from '@angular/core';
import { MONTHS_SHORT, padTwo } from '../utils/format.utils';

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

    const day = padTwo(parsed.getDate());
    const month = MONTHS_SHORT[parsed.getMonth()];
    const year = parsed.getFullYear();

    if (!includeTime) {
      return `${day} ${month} ${year}`;
    }

    const hours = padTwo(parsed.getHours());
    const minutes = padTwo(parsed.getMinutes());
    return `${day} ${month} ${year}, ${hours}:${minutes}`;
  }
}
