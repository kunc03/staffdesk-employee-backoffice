import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { map } from 'rxjs';
import { DateDisplayPipe } from '../../pipes/date-display.pipe';
import { RupiahPipe } from '../../pipes/rupiah.pipe';
import { EmployeeService } from '../../services/employee.service';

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

  private readonly usernameParam = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('username') ?? '')),
    { initialValue: '' },
  );

  readonly employee = computed(() => {
    const username = this.usernameParam();
    return username ? this.employeeService.getEmployeeByUsername(username) : undefined;
  });

  statusClass(status: string): string {
    return `status-${status.toLowerCase().replace(/\s+/g, '-')}`;
  }

  goBackToList(): void {
    void this.router.navigate(['/employees']);
  }
}
