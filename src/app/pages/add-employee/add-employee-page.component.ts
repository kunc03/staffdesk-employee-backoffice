import { Component, DestroyRef, inject, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { EmployeeFormComponent } from '../../components/employee-form/employee-form.component';
import { FormExitGuardTarget } from '../../guards/auth.guard';
import { Employee } from '../../models/employee.model';
import { EmployeeService, SIMULATED_LATENCY_MS } from '../../services/employee.service';
import { NotificationService } from '../../services/notification.service';
import { scheduleSimulatedAction } from '../../utils/format.utils';

@Component({
  selector: 'app-add-employee-page',
  standalone: true,
  imports: [EmployeeFormComponent],
  templateUrl: './add-employee-page.component.html',
})
export class AddEmployeePageComponent implements FormExitGuardTarget {
  private readonly employeeService = inject(EmployeeService);
  private readonly notificationService = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly latencyMs = inject(SIMULATED_LATENCY_MS);
  private readonly formComponent = viewChild(EmployeeFormComponent);

  readonly saving = signal(false);

  handleSave(employee: Employee): void {
    if (this.saving()) {
      return;
    }

    this.saving.set(true);
    scheduleSimulatedAction(this.latencyMs, this.destroyRef, () => {
      this.employeeService.addEmployee(employee);
      this.employeeService.markListRefreshPending();
      this.saving.set(false);
      this.notificationService.showSuccess(
        'Employee Added',
        `${employee.firstName} ${employee.lastName} (@${employee.username}) has been saved.`,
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
