import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { map } from 'rxjs';
import { DateDisplayPipe } from '../../pipes/date-display.pipe';
import { RupiahPipe } from '../../pipes/rupiah.pipe';
import { EmployeeService, SIMULATED_LATENCY_MS } from '../../services/employee.service';
import { scheduleSimulatedAction, toStatusBadgeClass } from '../../utils/format.utils';

@Component({
  selector: 'app-employee-detail-page',
  standalone: true,
  imports: [RupiahPipe, DateDisplayPipe],
  templateUrl: './employee-detail-page.component.html',
  styleUrl: './employee-detail-page.component.scss',
})
export class EmployeeDetailPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly employeeService = inject(EmployeeService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly latencyMs = inject(SIMULATED_LATENCY_MS);

  readonly skeletonFields = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  readonly loading = signal(false);

  private readonly usernameParam = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('username') ?? '')),
    { initialValue: '' },
  );

  readonly employee = computed(() => {
    const username = this.usernameParam();
    return username ? this.employeeService.getEmployeeByUsername(username) : undefined;
  });

  constructor() {
    if (this.latencyMs > 0 && this.employee()) {
      this.loading.set(true);
      scheduleSimulatedAction(Math.min(this.latencyMs, 380), this.destroyRef, () => {
        this.loading.set(false);
      });
    }
  }

  statusClass = toStatusBadgeClass;

  goBackToList(): void {
    void this.router.navigate(['/employees']);
  }
}
