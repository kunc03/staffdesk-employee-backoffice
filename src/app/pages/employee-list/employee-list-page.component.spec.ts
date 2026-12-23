import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { EmployeeService, SIMULATED_LATENCY_MS } from '../../services/employee.service';
import { NotificationService } from '../../services/notification.service';
import { EmployeeListPageComponent } from './employee-list-page.component';

@Component({ template: '', standalone: true })
class DummyDetailRouteComponent {}

describe('EmployeeListPageComponent', () => {
  let employeeService: EmployeeService;
  let notificationService: NotificationService;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [EmployeeListPageComponent],
      providers: [
        provideRouter([
          { path: 'employees/add', component: DummyDetailRouteComponent },
          { path: 'employees/:username/edit', component: DummyDetailRouteComponent },
          { path: 'employees/:username', component: DummyDetailRouteComponent },
        ]),
      ],
    }).compileComponents();

    employeeService = TestBed.inject(EmployeeService);
    notificationService = TestBed.inject(NotificationService);
    notificationService.clear();
  });

  it('navigates to edit page without toast on edit click and opens confirm dialog before deleting', () => {
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate');
    const fixture = TestBed.createComponent(EmployeeListPageComponent);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const initialCount = employeeService.employees().length;
    const firstEmployee = employeeService.paginatedEmployees()[0];
    const editBtn = el.querySelector('.btn-edit') as HTMLButtonElement;
    const deleteBtn = el.querySelector('.btn-delete') as HTMLButtonElement;

    editBtn.click();
    expect(navigateSpy).toHaveBeenCalledWith(['/employees', firstEmployee.username, 'edit']);
    expect(notificationService.notifications().length).toBe(0);

    deleteBtn.click();
    fixture.detectChanges();

    const dialogTitle = el.querySelector('#delete-dialog-title');
    expect(dialogTitle?.textContent?.trim()).toBe('Delete employee?');
    expect(employeeService.employees().length).toBe(initialCount);
    expect(notificationService.notifications().length).toBe(0);

    const cancelBtn = el.querySelector('.confirm-actions .btn-secondary') as HTMLButtonElement;
    cancelBtn.click();
    fixture.detectChanges();

    expect(el.querySelector('#delete-dialog-title')).toBeNull();
    expect(employeeService.employees().length).toBe(initialCount);

    (el.querySelector('.btn-delete') as HTMLButtonElement).click();
    fixture.detectChanges();

    const confirmBtn = el.querySelector('.confirm-actions .btn-danger') as HTMLButtonElement;
    confirmBtn.click();
    fixture.detectChanges();

    expect(el.querySelector('#delete-dialog-title')).toBeNull();
    expect(employeeService.employees().length).toBe(initialCount - 1);
    expect(employeeService.getEmployeeByUsername(firstEmployee.username)).toBeUndefined();

    const toasts = notificationService.notifications();
    expect(toasts.length).toBe(1);
    expect(toasts[0].variant).toBe('delete');
  });

  it('navigates to employee detail only when clicking the eye action button, not on row click', () => {
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate');
    const fixture = TestBed.createComponent(EmployeeListPageComponent);
    fixture.detectChanges();

    const firstRow = fixture.nativeElement.querySelector('tr.table-row') as HTMLTableRowElement;
    firstRow.click();
    expect(navigateSpy).not.toHaveBeenCalled();

    const firstEmployee = employeeService.paginatedEmployees()[0];
    const viewBtn = fixture.nativeElement.querySelector('.btn-view') as HTMLButtonElement;
    viewBtn.click();

    expect(navigateSpy).toHaveBeenCalledWith(['/employees', firstEmployee.username]);
  });

  it('toggles collapsible filter panel using reusable SearchableSelect controls and preserves search filters', () => {
    const initialFixture = TestBed.createComponent(EmployeeListPageComponent);
    initialFixture.detectChanges();
    const initialEl = initialFixture.nativeElement as HTMLElement;

    expect(initialEl.querySelector('h1')?.textContent?.trim()).toBe('Employees');
    expect(initialEl.querySelector('.page-subtitle')?.textContent?.trim()).toBe('120 employees');
    expect(initialEl.querySelector('#search-keyword')?.getAttribute('placeholder')).toBe(
      'Search employees...',
    );
    expect(initialEl.querySelector('#advanced-filters')).toBeNull();

    const filterBtn = initialEl.querySelector('.filter-toggle-btn') as HTMLButtonElement;
    filterBtn.click();
    initialFixture.detectChanges();

    expect(initialEl.querySelector('#advanced-filters')).toBeTruthy();
    expect(initialEl.querySelector('#advanced-filters')?.textContent).toContain(
      'Matches all selected filters (AND)',
    );
    expect(initialEl.querySelector('#search-group')?.textContent).toContain('All Groups');
    expect(initialEl.querySelector('#search-status')?.textContent).toContain('All Statuses');
    initialFixture.destroy();

    const sample = employeeService.employees()[0];
    employeeService.setGroupFilter(sample.group);
    employeeService.setPageSize(25);

    const firstFixture = TestBed.createComponent(EmployeeListPageComponent);
    firstFixture.detectChanges();
    firstFixture.destroy();

    const secondFixture = TestBed.createComponent(EmployeeListPageComponent);
    secondFixture.detectChanges();

    const secondEl = secondFixture.nativeElement as HTMLElement;
    const groupTrigger = secondEl.querySelector('#search-group') as HTMLButtonElement;
    const pageSizeSelect = secondEl.querySelector('#page-size') as HTMLSelectElement;
    const badge = secondEl.querySelector('.filter-count-badge') as HTMLElement;

    expect(groupTrigger.textContent).toContain(sample.group);
    expect(pageSizeSelect.value).toBe('25');
    expect(badge.textContent?.trim()).toBe('1');
    expect(secondEl.querySelector('.pagination-controls')).toBeNull();
    expect(secondEl.querySelector('.mobile-pagination')).toBeNull();
    expect(secondEl.querySelector('.pagination-bar')?.classList.contains('is-desktop-only')).toBe(
      true,
    );

    employeeService.setSearchQuery(sample.username);
    employeeService.setStatusFilter(sample.status);
    secondFixture.detectChanges();

    const searchInput = secondEl.querySelector('#search-keyword') as HTMLInputElement;
    const statusTrigger = secondEl.querySelector('#search-status') as HTMLButtonElement;
    expect(searchInput.value).toBe(sample.username);
    expect(statusTrigger.textContent).toContain(sample.status);
    expect(secondEl.querySelector('.filter-count-badge')?.textContent?.trim()).toBe('2');
    const inlineClearBtn = secondEl.querySelector('.subtitle-clear-btn') as HTMLButtonElement;
    expect(inlineClearBtn.textContent?.trim()).toBe('Clear filters');
    expect(secondEl.querySelector('.mobile-sort-bar')).toBeNull();
    expect(secondEl.querySelector('.pagination-bar')).toBeNull();

    const mobileRow = secondEl.querySelector('.mobile-row') as HTMLElement;
    expect(mobileRow).toBeTruthy();
    expect(mobileRow.querySelector('.mobile-name')?.textContent).toContain(sample.firstName);
    expect(mobileRow.querySelector('.mobile-group')?.textContent).toContain(sample.group);
    expect(mobileRow.querySelector('.mobile-salary')?.textContent).toContain('Rp.');
    expect(mobileRow.querySelectorAll('.action-buttons button').length).toBe(3);

    inlineClearBtn.click();
    secondFixture.detectChanges();
    expect(secondEl.querySelector('.page-subtitle')?.textContent?.trim()).toBe('120 employees');
    expect(secondEl.querySelector('.subtitle-clear-btn')).toBeNull();

    employeeService.setSearchQuery('no_such_employee_xyz_999');
    secondFixture.detectChanges();

    expect(secondEl.querySelector('.empty-state h2')?.textContent?.trim()).toBe(
      'No employees found',
    );
    expect(secondEl.querySelector('.pagination-bar')).toBeNull();

    const emptyClearBtn = secondEl.querySelector('.empty-state button') as HTMLButtonElement;
    expect(emptyClearBtn.textContent?.trim()).toBe('Clear filters');
    emptyClearBtn.click();
    secondFixture.detectChanges();

    expect(secondEl.querySelector('.page-subtitle')?.textContent?.trim()).toBe('120 employees');
    expect(secondEl.querySelector('.subtitle-clear-btn')).toBeNull();
  });

  it('renders mobile pagination controls with +-1 window and scrolls to top when changing pages', () => {
    const fixture = TestBed.createComponent(EmployeeListPageComponent);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const listCard = el.querySelector('.table-card') as HTMLElement;
    const scrollSpy = vi.fn();
    listCard.scrollIntoView = scrollSpy;

    const mobilePagination = el.querySelector('.mobile-pagination') as HTMLElement;
    const pageNums = () =>
      Array.from(mobilePagination.querySelectorAll('.mobile-page-num')).map((b) =>
        b.textContent?.trim(),
      );

    expect(pageNums()).toEqual(['1', '2', '3']);
    expect(mobilePagination.querySelector('.mobile-page-summary')?.textContent?.trim()).toBe(
      '1–10 of 120 employees · Page 1 of 12',
    );

    const prevBtn = mobilePagination.querySelector(
      '[aria-label="Previous page"]',
    ) as HTMLButtonElement;
    expect(prevBtn.disabled).toBe(true);

    const numButtons = mobilePagination.querySelectorAll('.mobile-page-num');
    (numButtons[2] as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(employeeService.safeCurrentPage()).toBe(3);
    expect(pageNums()).toEqual(['2', '3', '4']);
    const updatedButtons = mobilePagination.querySelectorAll('.mobile-page-num');
    expect(updatedButtons[1].classList.contains('is-active')).toBe(true);
    expect(updatedButtons[1].getAttribute('aria-current')).toBe('page');
    expect(mobilePagination.querySelector('.mobile-page-summary')?.textContent?.trim()).toBe(
      '21–30 of 120 employees · Page 3 of 12',
    );
    expect(scrollSpy).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
  });

  it('displays table and card skeletons when list refresh is pending with simulated latency', async () => {
    vi.useFakeTimers();
    try {
      TestBed.resetTestingModule();
      await TestBed.configureTestingModule({
        imports: [EmployeeListPageComponent],
        providers: [provideRouter([]), { provide: SIMULATED_LATENCY_MS, useValue: 450 }],
      }).compileComponents();

      const delayedService = TestBed.inject(EmployeeService);
      delayedService.markListRefreshPending();

      const fixture = TestBed.createComponent(EmployeeListPageComponent);
      fixture.detectChanges();

      const el = fixture.nativeElement as HTMLElement;
      expect(el.querySelector('[aria-label="Loading employee directory"]')).toBeTruthy();
      expect(el.querySelectorAll('.skeleton-table-row').length).toBe(6);
      expect(el.querySelectorAll('.skeleton-mobile-card').length).toBe(4);
      expect(el.querySelector('.pagination-bar')).toBeNull();

      vi.advanceTimersByTime(450);
      fixture.detectChanges();

      expect(el.querySelector('[aria-label="Loading employee directory"]')).toBeNull();
      expect(el.querySelectorAll('tr.table-row').length).toBe(10);
      expect(el.querySelector('.pagination-bar')).toBeTruthy();

      const target = delayedService.paginatedEmployees()[0];
      (el.querySelector('.btn-delete') as HTMLButtonElement).click();
      fixture.detectChanges();

      const confirmBtn = el.querySelector('.confirm-actions .btn-danger') as HTMLButtonElement;
      confirmBtn.click();
      fixture.detectChanges();

      expect(confirmBtn.disabled).toBe(true);
      expect(confirmBtn.textContent).toContain('Deleting...');
      expect(delayedService.getEmployeeByUsername(target.username)).toBeTruthy();

      vi.advanceTimersByTime(450);
      fixture.detectChanges();

      expect(delayedService.getEmployeeByUsername(target.username)).toBeUndefined();
      expect(el.querySelector('#delete-dialog-title')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});
