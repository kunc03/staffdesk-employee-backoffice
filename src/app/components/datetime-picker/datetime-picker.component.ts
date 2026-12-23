import {
  Component,
  ElementRef,
  HostListener,
  ViewChild,
  computed,
  forwardRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import {
  MONTHS_SHORT,
  formatLocalDateTime,
  padTwo,
  parseLocalDateTime,
} from '../../utils/format.utils';

interface CalendarDay {
  date: Date;
  label: number;
  inCurrentMonth: boolean;
  isToday: boolean;
  isSelected: boolean;
  isDisabled: boolean;
}

interface PopoverPosition {
  top: number | null;
  bottom: number | null;
  left: number;
  width: number;
}

const MONTH_NAMES: readonly string[] = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const WEEKDAYS: readonly string[] = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

@Component({
  selector: 'app-datetime-picker',
  standalone: true,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => DatetimePickerComponent),
      multi: true,
    },
  ],
  templateUrl: './datetime-picker.component.html',
  styleUrl: './datetime-picker.component.scss',
})
export class DatetimePickerComponent implements ControlValueAccessor {
  private readonly hostRef = inject(ElementRef<HTMLElement>);

  @ViewChild('triggerBtn') private triggerRef?: ElementRef<HTMLButtonElement>;

  readonly inputId = input<string>('datetime-picker');
  readonly placeholder = input<string>('Select date & time...');
  readonly invalid = input<boolean>(false);
  readonly maxDateTime = input<string>('');
  readonly alignRight = input<boolean>(false);

  readonly months = MONTH_NAMES;
  readonly weekdays = WEEKDAYS;
  readonly hours: readonly string[] = Array.from({ length: 24 }, (_, i) => padTwo(i));
  readonly minutes: readonly string[] = Array.from({ length: 60 }, (_, i) => padTwo(i));

  readonly isOpen = signal(false);
  readonly isDisabled = signal(false);
  readonly rawValue = signal('');
  readonly viewYear = signal(new Date().getFullYear());
  readonly viewMonth = signal(new Date().getMonth());
  readonly draftHour = signal(new Date().getHours());
  readonly draftMinute = signal(new Date().getMinutes());
  readonly popoverPos = signal<PopoverPosition>({
    top: 0,
    bottom: null,
    left: 12,
    width: 300,
  });

  readonly selectedDate = computed(() => parseLocalDateTime(this.rawValue()));
  readonly maxDateObj = computed(() => parseLocalDateTime(this.maxDateTime()));

  readonly yearOptions = computed(() => {
    const maxY = this.maxDateObj()?.getFullYear() ?? 2035;
    const years: number[] = [];
    for (let y = maxY; y >= 1945; y--) {
      years.push(y);
    }
    return years;
  });

  readonly displayValue = computed(() => {
    const sel = this.selectedDate();
    if (!sel) {
      return '';
    }
    const day = padTwo(sel.getDate());
    const month = MONTHS_SHORT[sel.getMonth()];
    const year = sel.getFullYear();
    const hour = padTwo(sel.getHours());
    const minute = padTwo(sel.getMinutes());
    return `${day} ${month} ${year}, ${hour}:${minute}`;
  });

  readonly canGoNextMonth = computed(() => {
    const max = this.maxDateObj();
    if (!max) {
      return true;
    }
    const y = this.viewYear();
    const m = this.viewMonth();
    return y < max.getFullYear() || (y === max.getFullYear() && m < max.getMonth());
  });

  readonly calendarDays = computed<CalendarDay[]>(() => {
    const year = this.viewYear();
    const month = this.viewMonth();
    const firstDayOfMonth = new Date(year, month, 1);
    const startOffset = firstDayOfMonth.getDay();
    const startDate = new Date(year, month, 1 - startOffset);

    const today = new Date();
    const selected = this.selectedDate();
    const max = this.maxDateObj();
    const maxDayEnd = max
      ? new Date(max.getFullYear(), max.getMonth(), max.getDate(), 23, 59, 59, 999)
      : null;

    const days: CalendarDay[] = [];
    for (let i = 0; i < 42; i++) {
      const cellDate = new Date(
        startDate.getFullYear(),
        startDate.getMonth(),
        startDate.getDate() + i,
      );
      days.push({
        date: cellDate,
        label: cellDate.getDate(),
        inCurrentMonth: cellDate.getMonth() === month,
        isToday: this.isSameCalendarDay(cellDate, today),
        isSelected: selected ? this.isSameCalendarDay(cellDate, selected) : false,
        isDisabled: maxDayEnd ? cellDate.getTime() > maxDayEnd.getTime() : false,
      });
    }
    return days;
  });

  isMonthDisabled(monthIdx: number): boolean {
    const max = this.maxDateObj();
    if (!max) {
      return false;
    }
    const y = this.viewYear();
    return y > max.getFullYear() || (y === max.getFullYear() && monthIdx > max.getMonth());
  }

  isHourDisabled(hour: number): boolean {
    const max = this.maxDateObj();
    const sel = this.selectedDate();
    if (!max || !sel || !this.isSameCalendarDay(sel, max)) {
      return false;
    }
    return hour > max.getHours();
  }

  isMinuteDisabled(minute: number): boolean {
    const max = this.maxDateObj();
    const sel = this.selectedDate();
    if (!max || !sel || !this.isSameCalendarDay(sel, max)) {
      return false;
    }
    const hour = this.draftHour();
    return hour > max.getHours() || (hour === max.getHours() && minute > max.getMinutes());
  }

  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(value: string | null): void {
    const normalized = value ?? '';
    this.rawValue.set(normalized);
    const parsed = parseLocalDateTime(normalized);
    if (parsed) {
      this.viewYear.set(parsed.getFullYear());
      this.viewMonth.set(parsed.getMonth());
      this.draftHour.set(parsed.getHours());
      this.draftMinute.set(parsed.getMinutes());
    } else {
      const base = this.clampToMax(new Date());
      this.draftHour.set(base.getHours());
      this.draftMinute.set(base.getMinutes());
    }
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.isDisabled.set(isDisabled);
    if (isDisabled) {
      this.isOpen.set(false);
    }
  }

  togglePopover(): void {
    if (this.isDisabled()) {
      return;
    }

    if (!this.isOpen()) {
      const active = this.selectedDate() ?? this.clampToMax(new Date());
      this.viewYear.set(active.getFullYear());
      this.viewMonth.set(active.getMonth());
      this.draftHour.set(active.getHours());
      this.draftMinute.set(active.getMinutes());
      this.updatePosition();
      this.isOpen.set(true);
    } else {
      this.closePopover();
    }
  }

  prevMonth(): void {
    const m = this.viewMonth();
    if (m === 0) {
      this.viewMonth.set(11);
      this.viewYear.update((y) => y - 1);
    } else {
      this.viewMonth.set(m - 1);
    }
  }

  nextMonth(): void {
    if (!this.canGoNextMonth()) {
      return;
    }
    const m = this.viewMonth();
    if (m === 11) {
      this.viewMonth.set(0);
      this.viewYear.update((y) => y + 1);
    } else {
      this.viewMonth.set(m + 1);
    }
  }

  onMonthSelect(event: Event): void {
    const target = event.target as HTMLSelectElement;
    const monthIdx = Number(target.value);
    if (this.isMonthDisabled(monthIdx)) {
      return;
    }
    this.viewMonth.set(monthIdx);
  }

  onYearSelect(event: Event): void {
    const target = event.target as HTMLSelectElement;
    const nextYear = Number(target.value);
    this.viewYear.set(nextYear);
    const max = this.maxDateObj();
    if (max && nextYear === max.getFullYear() && this.viewMonth() > max.getMonth()) {
      this.viewMonth.set(max.getMonth());
    }
  }

  onHourSelect(event: Event): void {
    const target = event.target as HTMLSelectElement;
    const nextHour = Number(target.value);
    if (this.isHourDisabled(nextHour)) {
      return;
    }
    this.applyTimeChange(nextHour, this.draftMinute());
  }

  onMinuteSelect(event: Event): void {
    const target = event.target as HTMLSelectElement;
    const nextMinute = Number(target.value);
    if (this.isMinuteDisabled(nextMinute)) {
      return;
    }
    this.applyTimeChange(this.draftHour(), nextMinute);
  }

  selectDay(day: CalendarDay): void {
    if (day.isDisabled) {
      return;
    }

    const existing = this.selectedDate();
    const hour = existing ? existing.getHours() : this.draftHour();
    const minute = existing ? existing.getMinutes() : this.draftMinute();
    const rawDate = new Date(
      day.date.getFullYear(),
      day.date.getMonth(),
      day.date.getDate(),
      hour,
      minute,
    );
    const nextDate = this.clampToMax(rawDate);

    this.viewYear.set(nextDate.getFullYear());
    this.viewMonth.set(nextDate.getMonth());
    this.draftHour.set(nextDate.getHours());
    this.draftMinute.set(nextDate.getMinutes());
    this.commitValue(formatLocalDateTime(nextDate));
  }

  selectNow(): void {
    const target = this.clampToMax(new Date());
    this.viewYear.set(target.getFullYear());
    this.viewMonth.set(target.getMonth());
    this.draftHour.set(target.getHours());
    this.draftMinute.set(target.getMinutes());
    this.commitValue(formatLocalDateTime(target));
    this.closePopover();
  }

  clearValue(event?: Event): void {
    event?.stopPropagation();
    this.commitValue('');
    this.onTouched();
  }

  closePopover(): void {
    if (this.isOpen()) {
      this.isOpen.set(false);
      this.onTouched();
    }
  }

  @HostListener('window:resize')
  @HostListener('window:scroll')
  onViewportChange(): void {
    if (this.isOpen()) {
      this.updatePosition();
    }
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.isOpen()) {
      return;
    }
    const target = event.target as Node | null;
    if (target && !this.hostRef.nativeElement.contains(target)) {
      this.closePopover();
    }
  }

  @HostListener('keydown.escape')
  onEscapeKey(): void {
    this.closePopover();
  }

  private applyTimeChange(hour: number, minute: number): void {
    const base = this.selectedDate() ?? this.clampToMax(new Date());
    const candidate = new Date(base.getFullYear(), base.getMonth(), base.getDate(), hour, minute);
    const clamped = this.clampToMax(candidate);
    this.draftHour.set(clamped.getHours());
    this.draftMinute.set(clamped.getMinutes());
    this.viewYear.set(clamped.getFullYear());
    this.viewMonth.set(clamped.getMonth());
    this.commitValue(formatLocalDateTime(clamped));
  }

  private clampToMax(date: Date): Date {
    const max = this.maxDateObj();
    if (max && date.getTime() > max.getTime()) {
      return new Date(max.getTime());
    }
    return date;
  }

  private isSameCalendarDay(a: Date, b: Date): boolean {
    return (
      a.getFullYear() === b.getFullYear() &&
      a.getMonth() === b.getMonth() &&
      a.getDate() === b.getDate()
    );
  }

  private commitValue(next: string): void {
    this.rawValue.set(next);
    this.onChange(next);
  }

  private updatePosition(): void {
    const el = this.triggerRef?.nativeElement;
    if (!el) {
      return;
    }

    const rect = el.getBoundingClientRect();
    const gap = 6;
    const isNarrow = window.innerWidth <= 420;
    const panelWidth = isNarrow ? Math.max(272, window.innerWidth - 24) : 300;
    const estimatedHeight = 376;

    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 72;
    const openUpward = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;

    let left = this.alignRight() ? rect.right - panelWidth : rect.left;
    left = Math.max(12, Math.min(left, window.innerWidth - panelWidth - 12));

    this.popoverPos.set({
      top: openUpward ? null : Math.max(72, rect.bottom + gap),
      bottom: openUpward ? Math.max(12, window.innerHeight - rect.top + gap) : null,
      left,
      width: panelWidth,
    });
  }
}
