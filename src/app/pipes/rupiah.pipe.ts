import { Pipe, PipeTransform } from '@angular/core';

/**
 * Formats numeric amounts as "Rp. xx.xxx,xx" (dot thousands, comma decimals).
 */
@Pipe({
  name: 'rupiah',
  standalone: true,
})
export class RupiahPipe implements PipeTransform {
  transform(value: number | string | null | undefined): string {
    if (value === null || value === undefined || value === '') {
      return 'Rp. 0,00';
    }

    const numericValue = typeof value === 'number' ? value : Number(value);
    if (!Number.isFinite(numericValue)) {
      return 'Rp. 0,00';
    }

    const isNegative = numericValue < 0;
    const fixed = Math.abs(numericValue).toFixed(2);
    const [integerPart, decimalPart] = fixed.split('.');
    const formattedInteger = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

    return `${isNegative ? '-' : ''}Rp. ${formattedInteger},${decimalPart}`;
  }
}
