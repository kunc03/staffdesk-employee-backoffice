import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService, DEMO_USERS } from '../../services/auth.service';
import { EmployeeService } from '../../services/employee.service';
import { NotificationService } from '../../services/notification.service';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './login-page.component.html',
  styleUrl: './login-page.component.scss',
})
export class LoginPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly employeeService = inject(EmployeeService);
  private readonly router = inject(Router);
  private readonly notificationService = inject(NotificationService);

  readonly demoAccounts = DEMO_USERS;
  readonly showPassword = signal(false);
  readonly authError = signal<string | null>(null);

  readonly loginForm = this.fb.nonNullable.group({
    username: ['', [Validators.required]],
    password: ['', [Validators.required]],
  });

  ngOnInit(): void {
    this.employeeService.ensureSeeded();
  }

  togglePasswordVisibility(): void {
    this.showPassword.update((visible) => !visible);
  }

  fillDemoCredentials(username: string, password: string): void {
    this.loginForm.setValue({ username, password });
    this.authError.set(null);
  }

  isFieldInvalid(field: 'username' | 'password'): boolean {
    const control = this.loginForm.controls[field];
    return control.invalid && (control.touched || control.dirty);
  }

  onSubmit(): void {
    this.authError.set(null);

    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    const { username, password } = this.loginForm.getRawValue();
    const result = this.authService.login(username, password);

    if (!result.ok) {
      this.authError.set(result.error ?? 'Authentication failed.');
      return;
    }

    this.employeeService.markListRefreshPending();
    this.notificationService.showSuccess('Welcome Back', `Signed in as ${username.trim()}.`);
    void this.router.navigate(['/employees']);
  }
}
