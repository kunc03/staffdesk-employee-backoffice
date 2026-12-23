import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  ViewChild,
  computed,
  inject,
  signal,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ConfirmDialogComponent } from '../../components/confirm-dialog/confirm-dialog.component';
import { SearchableSelectComponent } from '../../components/searchable-select/searchable-select.component';
import { Employee, SortColumn } from '../../models/employee.model';
import { DateDisplayPipe } from '../../pipes/date-display.pipe';
import { RupiahPipe } from '../../pipes/rupiah.pipe';
import { EmployeeService, SIMULATED_LATENCY_MS } from '../../services/employee.service';
import { NotificationService } from '../../services/notification.service';
import { scheduleSimulatedAction, toStatusBadgeClass } from '../../utils/format.utils';

const ALL_GROUPS_LABEL = 'All Groups';
const ALL_STATUSES_LABEL = 'All Statuses';

@Component({
  selector: 'app-employee-list-page',
  standalone: true,
  imports: [
    NgTemplateOutlet,
    RouterLink,
    SearchableSelectComponent,
    ConfirmDialogComponent,
    RupiahPipe,
    DateDisplayPipe,
  ],
  templateUrl: './employee-list-page.component.html',
  styleUrl: './employee-list-page.component.scss',
})
export class EmployeeListPageComponent {
  private readonly employeeService = inject(EmployeeService);
  private readonly notificationService = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly latencyMs = inject(SIMULATED_LATENCY_MS);

  @ViewChild('listTop') private listTopRef?: ElementRef<HTMLElement>;

  readonly skeletonRows = [0, 1, 2, 3, 4, 5];
  readonly skeletonCards = [0, 1, 2, 3];
  readonly loading = signal(false);
  readonly deleteTarget = signal<Employee | null>(null);
  readonly deleting = signal(false);

  readonly deleteConfirmMessage = computed(() => {
    const emp = this.deleteTarget();
    if (!emp) {
      return '';
    }
    return `Are you sure you want to delete ${emp.firstName} ${emp.lastName} (@${emp.username})? This action cannot be undone.`;
  });

  readonly groups = this.employeeService.groups;
  readonly statuses = this.employeeService.statuses;
  readonly groupFilterOptions: readonly string[] = [ALL_GROUPS_LABEL, ...this.groups];
  readonly statusFilterOptions: readonly string[] = [ALL_STATUSES_LABEL, ...this.statuses];
  readonly pageSizeOptions = this.employeeService.pageSizeOptions;

  readonly filters = this.employeeService.filters;
  readonly filtersExpanded = signal(this.hasActiveAdvancedFilters());
  readonly totalEmployees = computed(() => this.employeeService.employees().length);
  readonly totalFiltered = this.employeeService.totalFilteredCount;
  readonly totalPages = this.employeeService.totalPages;
  readonly currentPage = this.employeeService.safeCurrentPage;
  readonly employees = this.employeeService.paginatedEmployees;
  readonly activeFilterCount = this.employeeService.activeFilterCount;

  readonly advancedFilterCount = computed(() => {
    const { group, status } = this.filters();
    let count = 0;
    if (group !== 'ALL') count += 1;
    if (status !== 'ALL') count += 1;
    return count;
  });

  readonly selectedGroupOption = computed(() => {
    const current = this.filters().group;
    return current === 'ALL' ? ALL_GROUPS_LABEL : current;
  });

  readonly selectedStatusOption = computed(() => {
    const current = this.filters().status;
    return current === 'ALL' ? ALL_STATUSES_LABEL : current;
  });

  readonly rangeSummary = computed(() => {
    const total = this.totalFiltered();
    if (total === 0) {
      return '0 employees';
    }
    const page = this.currentPage();
    const size = this.filters().pageSize;
    const start = (page - 1) * size + 1;
    const end = Math.min(page * size, total);
    return `${start}–${end} of ${total} employees`;
  });

  readonly visiblePages = computed(() =>
    this.buildPageWindow(this.currentPage(), this.totalPages(), 5),
  );

  readonly mobileVisiblePages = computed(() =>
    this.buildPageWindow(this.currentPage(), this.totalPages(), 3),
  );

  constructor() {
    if (this.latencyMs > 0 && this.employeeService.consumeListRefreshPending()) {
      this.loading.set(true);
      scheduleSimulatedAction(this.latencyMs, this.destroyRef, () => {
        this.loading.set(false);
      });
    } else {
      this.employeeService.consumeListRefreshPending();
    }
  }

  private buildPageWindow(current: number, total: number, maxButtons: number): number[] {
    let start = Math.max(1, current - Math.floor(maxButtons / 2));
    const end = Math.min(total, start + maxButtons - 1);
    start = Math.max(1, end - maxButtons + 1);

    const pages: number[] = [];
    for (let p = start; p <= end; p++) {
      pages.push(p);
    }
    return pages;
  }

  toggleFilters(): void {
    this.filtersExpanded.update((open) => !open);
  }

  onSearchInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.employeeService.setSearchQuery(target.value);
  }

  clearSearchQuery(): void {
    this.employeeService.setSearchQuery('');
  }

  onGroupSelect(value: string): void {
    this.employeeService.setGroupFilter(value === ALL_GROUPS_LABEL || !value ? 'ALL' : value);
  }

  onStatusSelect(value: string): void {
    this.employeeService.setStatusFilter(value === ALL_STATUSES_LABEL || !value ? 'ALL' : value);
  }

  private hasActiveAdvancedFilters(): boolean {
    const { group, status } = this.employeeService.filters();
    return group !== 'ALL' || status !== 'ALL';
  }

  onPageSizeChange(event: Event): void {
    const target = event.target as HTMLSelectElement;
    const size = Number(target.value);
    if (Number.isFinite(size) && size > 0) {
      this.employeeService.setPageSize(size);
    }
  }

  resetFilters(): void {
    this.employeeService.resetFilters();
  }

  sortBy(column: SortColumn): void {
    this.employeeService.toggleSort(column);
  }

  getSortIndicator(column: SortColumn): string {
    const { sortColumn, sortDirection } = this.filters();
    if (sortColumn !== column) {
      return '↕';
    }
    return sortDirection === 'asc' ? '↑' : '↓';
  }

  goToPage(page: number): void {
    const prevPage = this.currentPage();
    this.employeeService.setCurrentPage(page);
    if (this.currentPage() !== prevPage) {
      const el = this.listTopRef?.nativeElement;
      if (el && typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }

  openDetail(employee: Employee): void {
    void this.router.navigate(['/employees', employee.username]);
  }

  onEditClick(event: Event, employee: Employee): void {
    event.stopPropagation();
    void this.router.navigate(['/employees', employee.username, 'edit']);
  }

  onDeleteClick(event: Event, employee: Employee): void {
    event.stopPropagation();
    if (this.deleting()) {
      return;
    }
    this.deleteTarget.set(employee);
  }

  cancelDelete(): void {
    if (this.deleting()) {
      return;
    }
    this.deleteTarget.set(null);
  }

  confirmDelete(): void {
    const target = this.deleteTarget();
    if (!target || this.deleting()) {
      return;
    }

    this.deleting.set(true);
    scheduleSimulatedAction(this.latencyMs, this.destroyRef, () => {
      const removed = this.employeeService.deleteEmployee(target.username);
      this.deleting.set(false);
      this.deleteTarget.set(null);
      if (removed) {
        const fullName = `${removed.firstName} ${removed.lastName}`;
        this.notificationService.showDelete(fullName, removed.username);
      }
    });
  }

  statusClass = toStatusBadgeClass;
}
