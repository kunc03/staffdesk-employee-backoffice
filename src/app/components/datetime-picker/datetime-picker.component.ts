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
  readonly placeholder = input<string>('Select date...');
  readonly invalid = input<boolean>(false);
  readonly maxDateTime = input<string>('');
  readonly alignRight = input<boolean>(false);

  readonly months = MONTH_NAMES;
  readonly weekdays = WEEKDAYS;

  readonly isOpen = signal(false);
  readonly isDisabled = signal(false);
  readonly rawValue = signal('');
  readonly viewYear = signal(new Date().getFullYear());
  readonly viewMonth = signal(new Date().getMonth());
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
    return `${day} ${month} ${year}`;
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
      const isSameDay = (a: Date, b: Date) =>
        a.getFullYear() === b.getFullYear() &&
        a.getMonth() === b.getMonth() &&
        a.getDate() === b.getDate();

      days.push({
        date: cellDate,
        label: cellDate.getDate(),
        inCurrentMonth: cellDate.getMonth() === month,
        isToday: isSameDay(cellDate, today),
        isSelected: selected ? isSameDay(cellDate, selected) : false,
        isDisabled: maxDayEnd ? cellDate.getTime() > maxDayEnd.getTime() : false,
      });
    }
    return days;
  });

  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(value: string | null): void {
    const normalized = value ?? '';
    this.rawValue.set(normalized);
    const parsed = parseLocalDateTime(normalized);
    if (parsed) {
      this.viewYear.set(parsed.getFullYear());
      this.viewMonth.set(parsed.getMonth());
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
      const active = this.selectedDate() ?? this.maxDateObj() ?? new Date();
      this.viewYear.set(active.getFullYear());
      this.viewMonth.set(active.getMonth());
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
    this.viewMonth.set(Number(target.value));
  }

  onYearSelect(event: Event): void {
    const target = event.target as HTMLSelectElement;
    this.viewYear.set(Number(target.value));
  }

  selectDay(day: CalendarDay): void {
    if (day.isDisabled) {
      return;
    }

    const existing = this.selectedDate();
    const hour = existing ? existing.getHours() : 0;
    const minute = existing ? existing.getMinutes() : 0;
    let nextDate = new Date(
      day.date.getFullYear(),
      day.date.getMonth(),
      day.date.getDate(),
      hour,
      minute,
    );

    const max = this.maxDateObj();
    if (max && nextDate.getTime() > max.getTime()) {
      nextDate = new Date(max.getTime());
    }

    this.viewYear.set(nextDate.getFullYear());
    this.viewMonth.set(nextDate.getMonth());
    this.commitValue(formatLocalDateTime(nextDate));
    this.closePopover();
  }

  selectToday(): void {
    const now = new Date();
    const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0);
    const max = this.maxDateObj();
    const target =
      max && todayMidnight.getTime() > max.getTime() ? new Date(max.getTime()) : todayMidnight;
    this.viewYear.set(target.getFullYear());
    this.viewMonth.set(target.getMonth());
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
    const estimatedHeight = 314;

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
