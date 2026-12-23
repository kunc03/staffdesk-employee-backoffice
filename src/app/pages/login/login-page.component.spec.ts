import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { EMPLOYEES_STORAGE_KEY } from '../../services/employee.service';
import { LoginPageComponent } from './login-page.component';

@Component({ template: '', standalone: true })
class DummyEmployeesComponent {}

describe('LoginPageComponent', () => {
  let authService: AuthService;
  let router: Router;

  beforeEach(async () => {
    sessionStorage.clear();
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [LoginPageComponent],
      providers: [provideRouter([{ path: 'employees', component: DummyEmployeesComponent }])],
    }).compileComponents();

    authService = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
  });

  it('shows error alert for invalid credentials and keeps user unauthenticated', () => {
    const fixture = TestBed.createComponent(LoginPageComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    component.loginForm.setValue({ username: 'wrong', password: 'bad' });
    component.onSubmit();
    fixture.detectChanges();

    const alert = fixture.nativeElement.querySelector('.auth-alert') as HTMLElement;
    expect(alert?.textContent).toContain('Invalid username or password');
    expect(authService.isAuthenticated()).toBe(false);
  });

  it('authenticates valid hardcoded credentials and navigates to /employees', () => {
    const navigateSpy = vi.spyOn(router, 'navigate');
    const fixture = TestBed.createComponent(LoginPageComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    component.fillDemoCredentials('admin', 'password123');
    component.onSubmit();

    expect(authService.isAuthenticated()).toBe(true);
    expect(navigateSpy).toHaveBeenCalledWith(['/employees']);
  });

  it('seeds dummy employees into localStorage on first visit without overwriting existing data', () => {
    const fixture = TestBed.createComponent(LoginPageComponent);
    fixture.detectChanges();

    const seededRaw = localStorage.getItem(EMPLOYEES_STORAGE_KEY);
    expect(seededRaw).toBeTruthy();
    const seededList = JSON.parse(seededRaw!) as { firstName: string }[];
    expect(seededList.length).toBe(120);

    // Simulate modified data already saved in localStorage
    const customList = [{ ...seededList[0], firstName: 'CustomSavedName' }];
    localStorage.setItem(EMPLOYEES_STORAGE_KEY, JSON.stringify(customList));

    const secondFixture = TestBed.createComponent(LoginPageComponent);
    secondFixture.detectChanges();

    const afterRevisit = JSON.parse(localStorage.getItem(EMPLOYEES_STORAGE_KEY)!) as {
      firstName: string;
    }[];
    expect(afterRevisit.length).toBe(1);
    expect(afterRevisit[0].firstName).toBe('CustomSavedName');
  });
});
