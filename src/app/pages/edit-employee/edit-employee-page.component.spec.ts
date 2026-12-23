import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { EmployeeFormComponent } from '../../components/employee-form/employee-form.component';
import { createMockEmployees } from '../../data/employee.data';
import { EmployeeService, SIMULATED_LATENCY_MS } from '../../services/employee.service';
import { NotificationService } from '../../services/notification.service';
import { EditEmployeePageComponent } from './edit-employee-page.component';

@Component({ template: '', standalone: true })
class DummyListComponent {}

describe('EditEmployeePageComponent', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('pre-populates employee data, prevents duplicate username collision, and saves updates', async () => {
    const mocks = createMockEmployees(2);
    const target = mocks[0];
    const other = mocks[1];

    await TestBed.configureTestingModule({
      imports: [EditEmployeePageComponent],
      providers: [
        provideRouter([{ path: 'employees', component: DummyListComponent }]),
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: of(convertToParamMap({ username: target.username })),
          },
        },
      ],
    }).compileComponents();

    const employeeService = TestBed.inject(EmployeeService);
    const notificationService = TestBed.inject(NotificationService);
    notificationService.clear();
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate');

    const fixture = TestBed.createComponent(EditEmployeePageComponent);
    fixture.detectChanges();

    const formComp = fixture.debugElement.query(By.directive(EmployeeFormComponent))
      .componentInstance as EmployeeFormComponent;

    expect(formComp.employeeForm.controls.username.value).toBe(target.username);
    expect(formComp.employeeForm.controls.firstName.value).toBe(target.firstName);
    expect(formComp.employeeForm.valid).toBe(true);

    formComp.employeeForm.controls.username.setValue(other.username);
    expect(formComp.employeeForm.controls.username.hasError('duplicateUsername')).toBe(true);

    formComp.employeeForm.patchValue({
      username: target.username,
      firstName: 'UpdatedFirst',
      basicSalary: '25000000',
    });

    formComp.onSubmit();

    const updated = employeeService.getEmployeeByUsername(target.username);
    expect(updated?.firstName).toBe('UpdatedFirst');
    expect(updated?.basicSalary).toBe(25000000);
    expect(notificationService.notifications().length).toBe(1);
    expect(notificationService.notifications()[0].variant).toBe('edit');
    expect(navigateSpy).toHaveBeenCalledWith(['/employees']);
  });

  it('prompts discard confirmation on exit only when edited values differ from initial record', async () => {
    const mocks = createMockEmployees(1);
    const target = mocks[0];

    await TestBed.configureTestingModule({
      imports: [EditEmployeePageComponent],
      providers: [
        provideRouter([{ path: 'employees', component: DummyListComponent }]),
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: of(convertToParamMap({ username: target.username })),
          },
        },
      ],
    }).compileComponents();

    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate');
    const fixture = TestBed.createComponent(EditEmployeePageComponent);
    fixture.detectChanges();

    const hostEl = fixture.nativeElement as HTMLElement;
    const formComp = fixture.debugElement.query(By.directive(EmployeeFormComponent))
      .componentInstance as EmployeeFormComponent;

    const backBtn = hostEl.querySelector('.back-icon-btn') as HTMLButtonElement;
    backBtn.click();
    fixture.detectChanges();
    expect(hostEl.querySelector('#discard-dialog-title')).toBeNull();
    expect(navigateSpy).toHaveBeenCalledWith(['/employees']);

    navigateSpy.mockClear();
    formComp.employeeForm.controls.firstName.setValue('ChangedName');
    const cancelBtn = hostEl.querySelector('.cancel-btn') as HTMLButtonElement;
    cancelBtn.click();
    fixture.detectChanges();

    expect(hostEl.querySelector('#discard-dialog-title')?.textContent?.trim()).toBe(
      'Discard unsaved changes?',
    );
    expect(navigateSpy).not.toHaveBeenCalled();

    const discardBtn = hostEl.querySelector('.confirm-actions .btn-danger') as HTMLButtonElement;
    discardBtn.click();
    fixture.detectChanges();
    expect(navigateSpy).toHaveBeenCalledWith(['/employees']);
  });

  it('displays skeleton loader when opening edit page and Saving spinner on save with latency', async () => {
    vi.useFakeTimers();
    try {
      const target = createMockEmployees(1)[0];

      await TestBed.configureTestingModule({
        imports: [EditEmployeePageComponent],
        providers: [
          provideRouter([{ path: 'employees', component: DummyListComponent }]),
          { provide: SIMULATED_LATENCY_MS, useValue: 400 },
          {
            provide: ActivatedRoute,
            useValue: {
              paramMap: of(convertToParamMap({ username: target.username })),
            },
          },
        ],
      }).compileComponents();

      const fixture = TestBed.createComponent(EditEmployeePageComponent);
      fixture.detectChanges();

      const hostEl = fixture.nativeElement as HTMLElement;
      expect(hostEl.querySelector('[aria-label="Loading employee form"]')).toBeTruthy();

      vi.advanceTimersByTime(380);
      fixture.detectChanges();

      expect(hostEl.querySelector('[aria-label="Loading employee form"]')).toBeNull();
      const formComp = fixture.debugElement.query(By.directive(EmployeeFormComponent))
        .componentInstance as EmployeeFormComponent;
      formComp.employeeForm.patchValue({ firstName: 'AsyncEdited' });
      formComp.onSubmit();
      fixture.detectChanges();

      const saveBtn = hostEl.querySelector('.save-btn') as HTMLButtonElement;
      expect(saveBtn.disabled).toBe(true);
      expect(saveBtn.textContent).toContain('Saving...');

      vi.advanceTimersByTime(400);
      fixture.detectChanges();

      const service = TestBed.inject(EmployeeService);
      expect(service.getEmployeeByUsername(target.username)?.firstName).toBe('AsyncEdited');
    } finally {
      vi.useRealTimers();
    }
  });
});
