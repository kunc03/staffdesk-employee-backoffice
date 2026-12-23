import { Component, DestroyRef, computed, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { EmployeeFormComponent } from '../../components/employee-form/employee-form.component';
import { FormExitGuardTarget } from '../../guards/auth.guard';
import { Employee } from '../../models/employee.model';
import { EmployeeService, SIMULATED_LATENCY_MS } from '../../services/employee.service';
import { NotificationService } from '../../services/notification.service';
import { scheduleSimulatedAction } from '../../utils/format.utils';

@Component({
  selector: 'app-edit-employee-page',
  standalone: true,
  imports: [RouterLink, EmployeeFormComponent],
  templateUrl: './edit-employee-page.component.html',
})
export class EditEmployeePageComponent implements FormExitGuardTarget {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly employeeService = inject(EmployeeService);
  private readonly notificationService = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly latencyMs = inject(SIMULATED_LATENCY_MS);
  private readonly formComponent = viewChild(EmployeeFormComponent);

  readonly skeletonFields = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  readonly loading = signal(false);
  readonly saving = signal(false);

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

  handleSave(updated: Employee): void {
    const current = this.employee();
    if (!current || this.saving()) {
      return;
    }

    this.saving.set(true);
    scheduleSimulatedAction(this.latencyMs, this.destroyRef, () => {
      this.employeeService.updateEmployee(current.username, updated);
      this.employeeService.markListRefreshPending();
      this.saving.set(false);
      this.notificationService.showEdit(
        `${updated.firstName} ${updated.lastName}`,
        updated.username,
      );
      void this.router.navigate(['/employees']);
    });
  }

  handleCancel(): void {
    if (this.saving()) {
      return;
    }
    void this.router.navigate(['/employees']);
  }

  requestExit(): void {
    if (this.saving()) {
      return;
    }
    this.formComponent()?.requestExit();
  }

  confirmRouteExit(): boolean | Promise<boolean> {
    if (this.saving()) {
      return false;
    }
    return this.formComponent()?.confirmRouteExit() ?? true;
  }
}
