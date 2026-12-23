import { Component, computed, inject, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { EmployeeFormComponent } from '../../components/employee-form/employee-form.component';
import { FormExitGuardTarget } from '../../guards/auth.guard';
import { Employee } from '../../models/employee.model';
import { EmployeeService } from '../../services/employee.service';
import { NotificationService } from '../../services/notification.service';

@Component({
  selector: 'app-edit-employee-page',
  standalone: true,
  imports: [RouterLink, EmployeeFormComponent],
  templateUrl: './edit-employee-page.component.html',
  styleUrl: './edit-employee-page.component.scss',
})
export class EditEmployeePageComponent implements FormExitGuardTarget {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly employeeService = inject(EmployeeService);
  private readonly notificationService = inject(NotificationService);
  private readonly formComponent = viewChild(EmployeeFormComponent);

  private readonly usernameParam = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('username') ?? '')),
    { initialValue: '' },
  );

  readonly employee = computed(() => {
    const username = this.usernameParam();
    return username ? this.employeeService.getEmployeeByUsername(username) : undefined;
  });

  handleSave(updated: Employee): void {
    const current = this.employee();
    if (!current) {
      return;
    }

    this.employeeService.updateEmployee(current.username, updated);
    this.notificationService.showEdit(`${updated.firstName} ${updated.lastName}`, updated.username);
    void this.router.navigate(['/employees']);
  }

  handleCancel(): void {
    void this.router.navigate(['/employees']);
  }

  requestExit(): void {
    this.formComponent()?.requestExit();
  }

  confirmRouteExit(): boolean | Promise<boolean> {
    return this.formComponent()?.confirmRouteExit() ?? true;
  }
}
