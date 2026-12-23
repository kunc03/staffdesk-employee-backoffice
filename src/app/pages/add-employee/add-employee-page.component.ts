import { Component, inject, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { EmployeeFormComponent } from '../../components/employee-form/employee-form.component';
import { FormExitGuardTarget } from '../../guards/auth.guard';
import { Employee } from '../../models/employee.model';
import { EmployeeService } from '../../services/employee.service';
import { NotificationService } from '../../services/notification.service';

@Component({
  selector: 'app-add-employee-page',
  standalone: true,
  imports: [EmployeeFormComponent],
  templateUrl: './add-employee-page.component.html',
  styleUrl: './add-employee-page.component.scss',
})
export class AddEmployeePageComponent implements FormExitGuardTarget {
  private readonly employeeService = inject(EmployeeService);
  private readonly notificationService = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly formComponent = viewChild(EmployeeFormComponent);

  handleSave(employee: Employee): void {
    this.employeeService.addEmployee(employee);
    this.notificationService.showSuccess(
      'Employee Added',
      `${employee.firstName} ${employee.lastName} (@${employee.username}) has been saved.`,
    );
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
