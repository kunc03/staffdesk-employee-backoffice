import { Injectable, InjectionToken, computed, signal } from '@angular/core';
import { EMPLOYEE_GROUPS, EMPLOYEE_STATUSES, createMockEmployees } from '../data/employee.data';
import { Employee, EmployeeFilterState, SortColumn, SortDirection } from '../models/employee.model';

export const EMPLOYEES_STORAGE_KEY = 'staffdesk_employees_v1';

export const SIMULATED_LATENCY_MS = new InjectionToken<number>('SIMULATED_LATENCY_MS', {
  providedIn: 'root',
  factory: () => 0,
});

const INITIAL_FILTER_STATE: EmployeeFilterState = {
  searchQuery: '',
  group: 'ALL',
  status: 'ALL',
  sortColumn: '',
  sortDirection: 'asc',
  pageSize: 10,
  currentPage: 1,
};

@Injectable({
  providedIn: 'root',
})
export class EmployeeService {
  readonly groups = EMPLOYEE_GROUPS;
  readonly statuses = EMPLOYEE_STATUSES;
  readonly pageSizeOptions: readonly number[] = [5, 10, 25, 50, 100];

  private readonly _employees = signal<Employee[]>(this.loadInitialEmployees());
  private readonly _filters = signal<EmployeeFilterState>({ ...INITIAL_FILTER_STATE });
  private readonly _pendingListRefresh = signal(false);

  readonly employees = this._employees.asReadonly();
  readonly filters = this._filters.asReadonly();

  readonly filteredEmployees = computed(() => {
    const list = this._employees();
    const { searchQuery, group, status } = this._filters();
    const query = searchQuery.trim().toLowerCase();

    return list.filter((emp) => {
      const matchesQuery =
        !query ||
        emp.username.toLowerCase().includes(query) ||
        emp.firstName.toLowerCase().includes(query) ||
        emp.lastName.toLowerCase().includes(query) ||
        `${emp.firstName} ${emp.lastName}`.toLowerCase().includes(query) ||
        emp.email.toLowerCase().includes(query);

      const matchesGroup = group === 'ALL' || emp.group === group;
      const matchesStatus = status === 'ALL' || emp.status === status;

      return matchesQuery && matchesGroup && matchesStatus;
    });
  });

  readonly sortedEmployees = computed(() => {
    const list = [...this.filteredEmployees()];
    const { sortColumn, sortDirection } = this._filters();

    if (!sortColumn) {
      return list;
    }

    const factor = sortDirection === 'asc' ? 1 : -1;

    return list.sort((a, b) => {
      if (sortColumn === 'basicSalary') {
        return (a.basicSalary - b.basicSalary) * factor;
      }

      const valA = String(a[sortColumn] ?? '').toLowerCase();
      const valB = String(b[sortColumn] ?? '').toLowerCase();
      return valA.localeCompare(valB) * factor;
    });
  });

  readonly totalFilteredCount = computed(() => this.sortedEmployees().length);

  readonly totalPages = computed(() => {
    const total = this.totalFilteredCount();
    const size = this._filters().pageSize;
    return Math.max(1, Math.ceil(total / size));
  });

  readonly safeCurrentPage = computed(() => {
    const current = this._filters().currentPage;
    const maxPage = this.totalPages();
    return Math.min(Math.max(1, current), maxPage);
  });

  readonly paginatedEmployees = computed(() => {
    const list = this.sortedEmployees();
    const page = this.safeCurrentPage();
    const size = this._filters().pageSize;
    const startIndex = (page - 1) * size;
    return list.slice(startIndex, startIndex + size);
  });

  readonly activeFilterCount = computed(() => {
    const { searchQuery, group, status } = this._filters();
    let count = 0;
    if (searchQuery.trim()) count += 1;
    if (group !== 'ALL') count += 1;
    if (status !== 'ALL') count += 1;
    return count;
  });

  setSearchQuery(searchQuery: string): void {
    this._filters.update((state) => ({
      ...state,
      searchQuery,
      currentPage: 1,
    }));
  }

  setGroupFilter(group: string): void {
    this._filters.update((state) => ({
      ...state,
      group,
      currentPage: 1,
    }));
  }

  setStatusFilter(status: string): void {
    this._filters.update((state) => ({
      ...state,
      status,
      currentPage: 1,
    }));
  }

  setPageSize(pageSize: number): void {
    this._filters.update((state) => ({
      ...state,
      pageSize,
      currentPage: 1,
    }));
  }

  setCurrentPage(page: number): void {
    const maxPage = this.totalPages();
    const clamped = Math.min(Math.max(1, page), maxPage);
    this._filters.update((state) => ({
      ...state,
      currentPage: clamped,
    }));
  }

  toggleSort(column: SortColumn): void {
    if (!column) {
      return;
    }

    this._filters.update((state) => {
      let nextDirection: SortDirection = 'asc';
      let nextColumn: SortColumn = column;

      if (state.sortColumn === column) {
        if (state.sortDirection === 'asc') {
          nextDirection = 'desc';
        } else {
          nextColumn = '';
          nextDirection = 'asc';
        }
      }

      return {
        ...state,
        sortColumn: nextColumn,
        sortDirection: nextDirection,
        currentPage: 1,
      };
    });
  }

  resetFilters(): void {
    this._filters.update((state) => ({
      ...INITIAL_FILTER_STATE,
      pageSize: state.pageSize,
    }));
  }

  getEmployeeByUsername(username: string): Employee | undefined {
    const normalized = username.trim().toLowerCase();
    return this._employees().find((emp) => emp.username.toLowerCase() === normalized);
  }

  isUsernameTaken(username: string, excludeUsername?: string): boolean {
    const normalized = username.trim().toLowerCase();
    const excluded = excludeUsername?.trim().toLowerCase();
    if (excluded && normalized === excluded) {
      return false;
    }
    return Boolean(this.getEmployeeByUsername(normalized));
  }

  ensureSeeded(): void {
    const stored = this.readFromStorage();
    if (!stored) {
      this.persistEmployees(this._employees());
    }
  }

  markListRefreshPending(): void {
    this._pendingListRefresh.set(true);
  }

  consumeListRefreshPending(): boolean {
    const pending = this._pendingListRefresh();
    if (pending) {
      this._pendingListRefresh.set(false);
    }
    return pending;
  }

  addEmployee(employee: Employee): void {
    this._employees.update((list) => [employee, ...list]);
    this.persistEmployees(this._employees());
  }

  updateEmployee(originalUsername: string, updated: Employee): boolean {
    const target = originalUsername.trim().toLowerCase();
    let found = false;

    this._employees.update((list) =>
      list.map((emp) => {
        if (emp.username.toLowerCase() === target) {
          found = true;
          return updated;
        }
        return emp;
      }),
    );

    if (found) {
      this.persistEmployees(this._employees());
    }

    return found;
  }

  deleteEmployee(username: string): Employee | null {
    const target = username.trim().toLowerCase();
    const existing = this._employees().find((emp) => emp.username.toLowerCase() === target);
    if (!existing) {
      return null;
    }

    this._employees.update((list) => list.filter((emp) => emp.username.toLowerCase() !== target));
    this.persistEmployees(this._employees());
    return existing;
  }

  private loadInitialEmployees(): Employee[] {
    const stored = this.readFromStorage();
    if (stored) {
      return stored;
    }

    const seeded = createMockEmployees(120);
    this.persistEmployees(seeded);
    return seeded;
  }

  private readFromStorage(): Employee[] | null {
    try {
      const raw = localStorage.getItem(EMPLOYEES_STORAGE_KEY);
      if (!raw) {
        return null;
      }
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed) || parsed.length === 0) {
        return null;
      }
      const valid = parsed.every(
        (item) =>
          item !== null &&
          typeof item === 'object' &&
          typeof (item as Partial<Employee>).username === 'string' &&
          typeof (item as Partial<Employee>).firstName === 'string' &&
          typeof (item as Partial<Employee>).email === 'string',
      );
      return valid ? (parsed as Employee[]) : null;
    } catch {
      return null;
    }
  }

  private persistEmployees(employees: Employee[]): void {
    try {
      localStorage.setItem(EMPLOYEES_STORAGE_KEY, JSON.stringify(employees));
    } catch {
      return;
    }
  }
}
