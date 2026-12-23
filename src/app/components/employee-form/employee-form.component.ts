import {
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { Employee } from '../../models/employee.model';
import { RupiahPipe } from '../../pipes/rupiah.pipe';
import { EmployeeService } from '../../services/employee.service';
import { formatLocalDateTime, normalizeDateTimeLocal } from '../../utils/format.utils';
import { DatetimePickerComponent } from '../datetime-picker/datetime-picker.component';
import { SearchableSelectComponent } from '../searchable-select/searchable-select.component';

const EMAIL_PATTERN = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const USERNAME_PATTERN = /^[a-zA-Z0-9._-]+$/;

function nonEmptyTrimmedValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const val = String(control.value ?? '');
    return val.trim().length === 0 ? { required: true } : null;
  };
}

function maxTodayDateTimeValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const val = control.value;
    if (!val) {
      return null;
    }
    const parsed = new Date(val);
    if (Number.isNaN(parsed.getTime())) {
      return { invalidDate: true };
    }
    if (parsed.getTime() > Date.now()) {
      return { futureDate: true };
    }
    return null;
  };
}

function numericSalaryValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const raw = control.value;
    if (raw === null || raw === undefined || raw === '') {
      return null;
    }
    const numeric = Number(raw);
    if (!Number.isFinite(numeric)) {
      return { notNumeric: true };
    }
    if (numeric <= 0) {
      return { minSalary: true };
    }
    return null;
  };
}

@Component({
  selector: 'app-employee-form',
  standalone: true,
  imports: [ReactiveFormsModule, SearchableSelectComponent, DatetimePickerComponent, RupiahPipe],
  templateUrl: './employee-form.component.html',
  styleUrl: './employee-form.component.scss',
})
export class EmployeeFormComponent implements OnDestroy {
  private readonly hostRef = inject(ElementRef<HTMLElement>);
  private readonly fb = inject(FormBuilder);
  private readonly employeeService = inject(EmployeeService);

  readonly initialEmployee = input<Employee | null>(null);
  readonly submitLabel = input<string>('Save');
  readonly submitting = input<boolean>(false);

  readonly formSubmit = output<Employee>();
  readonly formCancel = output<void>();

  readonly groups = this.employeeService.groups;
  readonly statuses = this.employeeService.statuses;
  readonly maxDateTimeLocal = signal(formatLocalDateTime(new Date()));
  readonly submitAttempted = signal(false);
  readonly discardConfirmOpen = signal(false);

  private initialSnapshot: Record<string, string> = {};
  private skipExitConfirm = false;
  private pendingExitResolver: ((allow: boolean) => void) | null = null;

  private readonly uniqueUsernameValidator: ValidatorFn = (
    control: AbstractControl,
  ): ValidationErrors | null => {
    const raw = String(control.value ?? '').trim();
    if (!raw) {
      return null;
    }
    const excludeUsername = this.initialEmployee()?.username;
    return this.employeeService.isUsernameTaken(raw, excludeUsername)
      ? { duplicateUsername: true }
      : null;
  };

  readonly employeeForm = this.fb.nonNullable.group({
    username: [
      '',
      [
        nonEmptyTrimmedValidator(),
        Validators.minLength(3),
        Validators.pattern(USERNAME_PATTERN),
        this.uniqueUsernameValidator,
      ],
    ],
    firstName: ['', [nonEmptyTrimmedValidator()]],
    lastName: ['', [nonEmptyTrimmedValidator()]],
    email: ['', [nonEmptyTrimmedValidator(), Validators.pattern(EMAIL_PATTERN)]],
    birthDate: ['', [Validators.required, maxTodayDateTimeValidator()]],
    basicSalary: ['', [Validators.required, numericSalaryValidator()]],
    status: ['', [Validators.required]],
    group: ['', [Validators.required]],
    description: ['', [Validators.required]],
  });

  constructor() {
    effect(() => {
      const emp = this.initialEmployee();
      this.submitAttempted.set(false);
      if (emp) {
        this.employeeForm.reset({
          username: emp.username,
          firstName: emp.firstName,
          lastName: emp.lastName,
          email: emp.email,
          birthDate: normalizeDateTimeLocal(emp.birthDate),
          basicSalary: String(emp.basicSalary),
          status: emp.status,
          group: emp.group,
          description: normalizeDateTimeLocal(emp.description),
        });
      } else {
        this.employeeForm.reset({
          username: '',
          firstName: '',
          lastName: '',
          email: '',
          birthDate: '',
          basicSalary: '',
          status: '',
          group: '',
          description: '',
        });
      }
      this.employeeForm.controls.username.updateValueAndValidity({ emitEvent: false });
      this.skipExitConfirm = false;
      this.initialSnapshot = { ...this.employeeForm.getRawValue() };
    });

    this.employeeForm.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      this.skipExitConfirm = false;
    });

    this.employeeForm.controls.birthDate.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      this.maxDateTimeLocal.set(formatLocalDateTime(new Date()));
    });
  }

  ngOnDestroy(): void {
    if (this.pendingExitResolver) {
      this.pendingExitResolver(false);
      this.pendingExitResolver = null;
    }
  }

  hasError(fieldName: keyof typeof this.employeeForm.controls): boolean {
    const control = this.employeeForm.controls[fieldName];
    return control.invalid && (control.touched || control.dirty || this.submitAttempted());
  }

  getErrorMessage(fieldName: keyof typeof this.employeeForm.controls): string {
    const control = this.employeeForm.controls[fieldName];
    const errors = control.errors;
    if (!errors) {
      return '';
    }

    if (errors['required']) {
      return 'This field is mandatory.';
    }
    if (errors['minlength']) {
      return 'Username must be at least 3 characters.';
    }
    if (errors['pattern']) {
      if (fieldName === 'email') {
        return 'Please enter a valid email address (e.g. name@domain.com).';
      }
      return 'Use only letters, numbers, dots, underscores, or hyphens.';
    }
    if (errors['duplicateUsername']) {
      return 'This username already exists. Please choose another.';
    }
    if (errors['futureDate']) {
      return 'Birth date cannot exceed today.';
    }
    if (errors['invalidDate']) {
      return 'Please select a valid date and time.';
    }
    if (errors['notNumeric']) {
      return 'Basic salary must be a valid number.';
    }
    if (errors['minSalary']) {
      return 'Basic salary must be greater than 0.';
    }

    return 'Invalid value.';
  }

  onSubmit(): void {
    if (this.submitting()) {
      return;
    }

    this.submitAttempted.set(true);
    this.maxDateTimeLocal.set(formatLocalDateTime(new Date()));
    this.employeeForm.controls.birthDate.updateValueAndValidity();

    if (this.employeeForm.invalid) {
      this.employeeForm.markAllAsTouched();
      const firstInvalid = this.hostRef.nativeElement.querySelector(
        '.is-invalid',
      ) as HTMLElement | null;
      firstInvalid?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
      return;
    }

    this.skipExitConfirm = true;
    const raw = this.employeeForm.getRawValue();
    this.formSubmit.emit({
      username: raw.username.trim().toLowerCase(),
      firstName: raw.firstName.trim(),
      lastName: raw.lastName.trim(),
      email: raw.email.trim(),
      birthDate: raw.birthDate,
      basicSalary: Number(raw.basicSalary),
      status: raw.status,
      group: raw.group,
      description: raw.description,
    });
  }

  hasUnsavedChanges(): boolean {
    if (this.skipExitConfirm) {
      return false;
    }
    const current = this.employeeForm.getRawValue();
    return (Object.keys(current) as Array<keyof typeof current>).some(
      (key) => current[key] !== (this.initialSnapshot[key] ?? ''),
    );
  }

  requestExit(): void {
    if (this.submitting()) {
      return;
    }
    if (!this.hasUnsavedChanges()) {
      this.formCancel.emit();
      return;
    }
    this.pendingExitResolver = null;
    this.discardConfirmOpen.set(true);
  }

  confirmRouteExit(): boolean | Promise<boolean> {
    if (!this.hasUnsavedChanges()) {
      return true;
    }
    this.discardConfirmOpen.set(true);
    return new Promise<boolean>((resolve) => {
      this.pendingExitResolver = resolve;
    });
  }

  keepEditing(): void {
    this.discardConfirmOpen.set(false);
    if (this.pendingExitResolver) {
      this.pendingExitResolver(false);
      this.pendingExitResolver = null;
    }
  }

  confirmDiscard(): void {
    this.skipExitConfirm = true;
    this.discardConfirmOpen.set(false);
    if (this.pendingExitResolver) {
      this.pendingExitResolver(true);
      this.pendingExitResolver = null;
      return;
    }
    this.formCancel.emit();
  }

  onCancel(): void {
    this.requestExit();
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.discardConfirmOpen()) {
      this.keepEditing();
    }
  }
}
