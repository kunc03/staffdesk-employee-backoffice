import {
  Component,
  ElementRef,
  HostListener,
  ViewChild,
  computed,
  forwardRef,
  inject,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

export interface DropdownPosition {
  top: number | null;
  bottom: number | null;
  left: number;
  width: number;
  optionsMaxHeight: number;
  openUpward: boolean;
}

@Component({
  selector: 'app-searchable-select',
  standalone: true,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => SearchableSelectComponent),
      multi: true,
    },
  ],
  templateUrl: './searchable-select.component.html',
  styleUrl: './searchable-select.component.scss',
})
export class SearchableSelectComponent implements ControlValueAccessor {
  private readonly hostRef = inject(ElementRef<HTMLElement>);

  @ViewChild('triggerBtn') private triggerRef?: ElementRef<HTMLButtonElement>;
  @ViewChild('searchInput') private searchInputRef?: ElementRef<HTMLInputElement>;

  readonly options = input<readonly string[]>([]);
  readonly placeholder = input<string>('Select an option...');
  readonly searchPlaceholder = input<string>('Search...');
  readonly searchable = input<boolean>(true);
  readonly invalid = input<boolean>(false);
  readonly inputId = input<string>('searchable-select');
  readonly value = input<string | undefined>(undefined);
  readonly valueChange = output<string>();

  readonly isOpen = signal(false);
  readonly searchText = signal('');
  readonly selectedValue = linkedSignal(() => this.value() ?? '');
  readonly isDisabled = signal(false);
  readonly panelPos = signal<DropdownPosition>({
    top: 0,
    bottom: null,
    left: 0,
    width: 240,
    optionsMaxHeight: 220,
    openUpward: false,
  });

  readonly filteredOptions = computed(() => {
    const list = this.options();
    if (!this.searchable()) {
      return list;
    }
    const query = this.searchText().trim().toLowerCase();
    if (!query) {
      return list;
    }
    return list.filter((item) => item.toLowerCase().includes(query));
  });

  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(value: string | null): void {
    this.selectedValue.set(value ?? '');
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

  toggleDropdown(): void {
    if (this.isDisabled()) {
      return;
    }

    const nextOpen = !this.isOpen();
    if (nextOpen) {
      this.updatePosition();
      this.isOpen.set(true);
      this.searchText.set('');
      if (this.searchable()) {
        setTimeout(() => {
          this.searchInputRef?.nativeElement.focus({ preventScroll: true });
        }, 0);
      }
    } else {
      this.isOpen.set(false);
      this.onTouched();
    }
  }

  onSearchInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.searchText.set(target.value);
  }

  clearSearch(event: Event): void {
    event.stopPropagation();
    this.searchText.set('');
    this.searchInputRef?.nativeElement.focus({ preventScroll: true });
  }

  selectOption(option: string): void {
    this.selectedValue.set(option);
    this.onChange(option);
    this.valueChange.emit(option);
    this.onTouched();
    this.isOpen.set(false);
    this.searchText.set('');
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
      this.isOpen.set(false);
      this.onTouched();
    }
  }

  @HostListener('keydown.escape')
  onEscapeKey(): void {
    if (this.isOpen()) {
      this.isOpen.set(false);
      this.onTouched();
    }
  }

  private updatePosition(): void {
    const el = this.triggerRef?.nativeElement;
    if (!el) {
      return;
    }

    const rect = el.getBoundingClientRect();
    const gap = 6;
    const searchHeaderHeight = this.searchable() ? 58 : 0;
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 72;

    const minComfortableOptionsHeight = 132;
    const minComfortableTotalHeight = searchHeaderHeight + minComfortableOptionsHeight;

    const openUpward = spaceBelow < minComfortableTotalHeight && spaceAbove > spaceBelow;
    const availableSpace = openUpward ? spaceAbove : spaceBelow;
    const optionsMaxHeight = Math.max(100, Math.min(220, availableSpace - searchHeaderHeight - 14));

    this.panelPos.set({
      top: openUpward ? null : rect.bottom + gap,
      bottom: openUpward ? window.innerHeight - rect.top + gap : null,
      left: Math.max(12, rect.left),
      width: rect.width > 0 ? rect.width : 240,
      optionsMaxHeight,
      openUpward,
    });
  }
}
