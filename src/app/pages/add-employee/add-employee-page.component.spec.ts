import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';
import { EmployeeFormComponent } from '../../components/employee-form/employee-form.component';
import { EmployeeService, SIMULATED_LATENCY_MS } from '../../services/employee.service';
import { AddEmployeePageComponent } from './add-employee-page.component';

@Component({ template: '', standalone: true })
class DummyRouteComponent {}

describe('AddEmployeePageComponent', () => {
  let employeeService: EmployeeService;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [AddEmployeePageComponent],
      providers: [provideRouter([{ path: 'employees', component: DummyRouteComponent }])],
    }).compileComponents();

    employeeService = TestBed.inject(EmployeeService);
  });

  it('prevents saving when mandatory fields are empty', () => {
    const initialCount = employeeService.employees().length;
    const fixture = TestBed.createComponent(AddEmployeePageComponent);
    fixture.detectChanges();

    const formComp = fixture.debugElement.query(By.directive(EmployeeFormComponent))
      .componentInstance as EmployeeFormComponent;
    formComp.onSubmit();

    expect(formComp.employeeForm.invalid).toBe(true);
    expect(employeeService.employees().length).toBe(initialCount);
  });

  it('rejects future birthDate, invalid email, and non-numeric basicSalary', () => {
    const fixture = TestBed.createComponent(AddEmployeePageComponent);
    fixture.detectChanges();

    const formComp = fixture.debugElement.query(By.directive(EmployeeFormComponent))
      .componentInstance as EmployeeFormComponent;
    const futureDate = new Date(Date.now() + 86_400_000).toISOString().slice(0, 16);

    formComp.employeeForm.patchValue({
      username: 'new.employee',
      firstName: 'New',
      lastName: 'Employee',
      email: 'not-an-email',
      birthDate: futureDate,
      basicSalary: 'abc',
      status: 'Active',
      group: 'Engineering',
      description: '2026-12-20T10:00',
    });

    expect(formComp.employeeForm.controls.email.hasError('pattern')).toBe(true);
    expect(formComp.employeeForm.controls.birthDate.hasError('futureDate')).toBe(true);
    expect(formComp.employeeForm.controls.basicSalary.hasError('notNumeric')).toBe(true);
  });

  it('saves a valid employee and adds it to EmployeeService', () => {
    const initialCount = employeeService.employees().length;
    const fixture = TestBed.createComponent(AddEmployeePageComponent);
    fixture.detectChanges();

    const formComp = fixture.debugElement.query(By.directive(EmployeeFormComponent))
      .componentInstance as EmployeeFormComponent;

    formComp.employeeForm.setValue({
      username: 'test.validuser',
      firstName: 'Test',
      lastName: 'User',
      email: 'test.user@workhub.id',
      birthDate: '1996-05-12T08:30',
      basicSalary: '14500000',
      status: 'Active',
      group: 'Engineering',
      description: '2026-12-22T09:00',
    });

    formComp.onSubmit();

    expect(formComp.employeeForm.valid).toBe(true);
    expect(employeeService.employees().length).toBe(initialCount + 1);
    expect(employeeService.getEmployeeByUsername('test.validuser')?.basicSalary).toBe(14500000);
  });

  it('navigates immediately on back or cancel when untouched and confirms discard when edited', () => {
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate');
    const fixture = TestBed.createComponent(AddEmployeePageComponent);
    fixture.detectChanges();

    const hostEl = fixture.nativeElement as HTMLElement;
    expect(hostEl.querySelector('.form-required-note')?.textContent?.trim()).toBe(
      '* Required fields',
    );
    expect(hostEl.querySelector('.cancel-btn')?.classList.contains('btn-ghost')).toBe(true);

    const backBtn = hostEl.querySelector('.back-icon-btn') as HTMLButtonElement;
    backBtn.click();
    fixture.detectChanges();
    expect(hostEl.querySelector('#discard-dialog-title')).toBeNull();
    expect(navigateSpy).toHaveBeenCalledWith(['/employees']);

    navigateSpy.mockClear();
    const formComp = fixture.debugElement.query(By.directive(EmployeeFormComponent))
      .componentInstance as EmployeeFormComponent;
    formComp.employeeForm.controls.firstName.setValue('Andi');

    const cancelBtn = hostEl.querySelector('.cancel-btn') as HTMLButtonElement;
    cancelBtn.click();
    fixture.detectChanges();

    const dialogTitle = hostEl.querySelector('#discard-dialog-title');
    expect(dialogTitle?.textContent?.trim()).toBe('Discard unsaved changes?');
    expect(navigateSpy).not.toHaveBeenCalled();

    const keepBtn = hostEl.querySelector('.confirm-actions .btn-secondary') as HTMLButtonElement;
    keepBtn.click();
    fixture.detectChanges();
    expect(hostEl.querySelector('#discard-dialog-title')).toBeNull();
    expect(formComp.employeeForm.controls.firstName.value).toBe('Andi');
    expect(navigateSpy).not.toHaveBeenCalled();

    backBtn.click();
    fixture.detectChanges();
    const discardBtn = hostEl.querySelector('.confirm-actions .btn-danger') as HTMLButtonElement;
    discardBtn.click();
    fixture.detectChanges();
    expect(navigateSpy).toHaveBeenCalledWith(['/employees']);
  });

  it('shows Saving loading state during simulated API latency before adding employee', async () => {
    vi.useFakeTimers();
    try {
      TestBed.resetTestingModule();
      await TestBed.configureTestingModule({
        imports: [AddEmployeePageComponent],
        providers: [
          provideRouter([{ path: 'employees', component: DummyRouteComponent }]),
          { provide: SIMULATED_LATENCY_MS, useValue: 400 },
        ],
      }).compileComponents();

      const delayedService = TestBed.inject(EmployeeService);
      const initialCount = delayedService.employees().length;
      const router = TestBed.inject(Router);
      const navigateSpy = vi.spyOn(router, 'navigate');

      const fixture = TestBed.createComponent(AddEmployeePageComponent);
      fixture.detectChanges();

      const formComp = fixture.debugElement.query(By.directive(EmployeeFormComponent))
        .componentInstance as EmployeeFormComponent;
      formComp.employeeForm.setValue({
        username: 'async.user',
        firstName: 'Async',
        lastName: 'User',
        email: 'async.user@workhub.id',
        birthDate: '1997-04-10T09:15',
        basicSalary: '12000000',
        status: 'Active',
        group: 'Engineering',
        description: '2026-12-23T11:00',
      });

      formComp.onSubmit();
      fixture.detectChanges();

      const saveBtn = fixture.nativeElement.querySelector('.save-btn') as HTMLButtonElement;
      expect(saveBtn.disabled).toBe(true);
      expect(saveBtn.textContent).toContain('Saving...');
      expect(delayedService.employees().length).toBe(initialCount);

      vi.advanceTimersByTime(400);
      fixture.detectChanges();

      expect(delayedService.employees().length).toBe(initialCount + 1);
      expect(delayedService.consumeListRefreshPending()).toBe(true);
      expect(navigateSpy).toHaveBeenCalledWith(['/employees']);
    } finally {
      vi.useRealTimers();
    }
  });
});
