import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { createMockEmployees } from '../../data/employee.data';
import { RupiahPipe } from '../../pipes/rupiah.pipe';
import { SIMULATED_LATENCY_MS } from '../../services/employee.service';
import { EmployeeDetailPageComponent } from './employee-detail-page.component';

@Component({ template: '', standalone: true })
class DummyListComponent {}

describe('EmployeeDetailPageComponent', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders formatted Rp. xx.xxx,xx salary and navigates back on OK', async () => {
    const sample = createMockEmployees(1)[0];

    await TestBed.configureTestingModule({
      imports: [EmployeeDetailPageComponent],
      providers: [
        provideRouter([{ path: 'employees', component: DummyListComponent }]),
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: of(convertToParamMap({ username: sample.username })),
          },
        },
      ],
    }).compileComponents();

    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate');

    const fixture = TestBed.createComponent(EmployeeDetailPageComponent);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const expectedSalary = new RupiahPipe().transform(sample.basicSalary);

    expect(el.querySelector('h1')?.textContent).toContain(`${sample.firstName} ${sample.lastName}`);
    expect(el.querySelector('.salary-value')?.textContent).toContain(expectedSalary);
    expect(el.querySelector('.footer-note')).toBeNull();

    const okBtn = el.querySelector('.ok-btn') as HTMLButtonElement;
    expect(okBtn.textContent?.trim()).toBe('OK');
    okBtn.click();

    expect(navigateSpy).toHaveBeenCalledWith(['/employees']);
  });

  it('displays detail skeleton loader during simulated latency before showing employee info', async () => {
    vi.useFakeTimers();
    try {
      const sample = createMockEmployees(1)[0];

      await TestBed.configureTestingModule({
        imports: [EmployeeDetailPageComponent],
        providers: [
          provideRouter([{ path: 'employees', component: DummyListComponent }]),
          { provide: SIMULATED_LATENCY_MS, useValue: 350 },
          {
            provide: ActivatedRoute,
            useValue: {
              paramMap: of(convertToParamMap({ username: sample.username })),
            },
          },
        ],
      }).compileComponents();

      const fixture = TestBed.createComponent(EmployeeDetailPageComponent);
      fixture.detectChanges();

      const el = fixture.nativeElement as HTMLElement;
      expect(el.querySelector('[aria-label="Loading employee detail"]')).toBeTruthy();

      vi.advanceTimersByTime(350);
      fixture.detectChanges();

      expect(el.querySelector('[aria-label="Loading employee detail"]')).toBeNull();
      expect(el.querySelector('h1')?.textContent).toContain(
        `${sample.firstName} ${sample.lastName}`,
      );
    } finally {
      vi.useRealTimers();
    }
  });
});
