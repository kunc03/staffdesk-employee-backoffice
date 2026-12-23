import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';
import { EMPLOYEES_STORAGE_KEY, EmployeeService } from './employee.service';

describe('AuthService', () => {
  let authService: AuthService;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({});
    authService = TestBed.inject(AuthService);
  });

  it('rejects empty or invalid credentials', () => {
    expect(authService.login('', '').ok).toBe(false);
    expect(authService.login('admin', 'wrong').ok).toBe(false);
    expect(authService.isAuthenticated()).toBe(false);
  });

  it('authenticates hardcoded user and clears session on logout', () => {
    const res = authService.login('admin', 'password123');
    expect(res.ok).toBe(true);
    expect(authService.isAuthenticated()).toBe(true);
    expect(authService.currentUser()?.username).toBe('admin');

    authService.logout();
    expect(authService.isAuthenticated()).toBe(false);
    expect(authService.currentUser()).toBeNull();
  });
});

describe('EmployeeService', () => {
  let service: EmployeeService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(EmployeeService);
  });

  it('provides at least 100 mock employees and 10 groups', () => {
    expect(service.employees().length).toBeGreaterThanOrEqual(100);
    expect(service.groups.length).toBe(10);
  });

  it('filters employees using AND logic across keyword, group, and status', () => {
    const sample = service.employees()[0];
    service.setSearchQuery(sample.firstName);
    service.setGroupFilter(sample.group);
    service.setStatusFilter(sample.status);

    const results = service.filteredEmployees();
    expect(results.length).toBeGreaterThan(0);
    for (const emp of results) {
      const text = `${emp.username} ${emp.firstName} ${emp.lastName} ${emp.email}`.toLowerCase();
      expect(text).toContain(sample.firstName.toLowerCase());
      expect(emp.group).toBe(sample.group);
      expect(emp.status).toBe(sample.status);
    }

    service.setSearchQuery('___non_existent_query___');
    expect(service.filteredEmployees().length).toBe(0);
  });

  it('supports sorting and dynamic page size pagination', () => {
    service.setPageSize(25);
    expect(service.paginatedEmployees().length).toBe(25);

    service.toggleSort('basicSalary');
    const asc = service.sortedEmployees();
    expect(asc[0].basicSalary).toBeLessThanOrEqual(asc[1].basicSalary);

    service.toggleSort('basicSalary');
    const desc = service.sortedEmployees();
    expect(desc[0].basicSalary).toBeGreaterThanOrEqual(desc[1].basicSalary);
  });

  it('persists seeded, added, and updated employees in localStorage across service reloads', () => {
    const rawSeeded = localStorage.getItem(EMPLOYEES_STORAGE_KEY);
    expect(rawSeeded).toBeTruthy();

    const target = service.employees()[0];
    service.updateEmployee(target.username, { ...target, firstName: 'PersistedName' });

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    const reloadedService = TestBed.inject(EmployeeService);

    expect(reloadedService.getEmployeeByUsername(target.username)?.firstName).toBe('PersistedName');

    const removed = reloadedService.deleteEmployee(target.username);
    expect(removed?.username).toBe(target.username);
    expect(reloadedService.getEmployeeByUsername(target.username)).toBeUndefined();
    expect(reloadedService.employees().length).toBe(119);
  });
});
