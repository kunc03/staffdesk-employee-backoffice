import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { NavbarComponent } from './navbar.component';

@Component({ template: '', standalone: true })
class DummyPageComponent {}

describe('NavbarComponent', () => {
  let authService: AuthService;

  beforeEach(async () => {
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [NavbarComponent],
      providers: [
        provideRouter([
          { path: 'login', component: DummyPageComponent },
          { path: 'employees', component: DummyPageComponent },
          {
            path: 'employees/add',
            component: DummyPageComponent,
            data: { hideBottomNav: true },
          },
        ]),
      ],
    }).compileComponents();

    authService = TestBed.inject(AuthService);
    authService.login('admin', 'password123');
  });

  it('renders mobile bottom navigation and toggles header profile popover with logout', () => {
    const fixture = TestBed.createComponent(NavbarComponent);
    fixture.detectChanges();

    const hostEl = fixture.nativeElement as HTMLElement;
    const bottomNav = hostEl.querySelector('.bottom-nav') as HTMLElement;
    expect(bottomNav).toBeTruthy();
    expect(bottomNav.textContent).toContain('Employees');
    expect(bottomNav.textContent).toContain('Add Employee');

    expect(hostEl.querySelector('#mobile-profile-popover')).toBeNull();

    const profileTrigger = hostEl.querySelector('.profile-menu-trigger') as HTMLButtonElement;
    profileTrigger.click();
    fixture.detectChanges();

    const popover = hostEl.querySelector('#mobile-profile-popover') as HTMLElement;
    expect(popover).toBeTruthy();
    expect(popover.textContent).toContain('System Administrator');
    expect(popover.textContent).toContain('@admin');

    const logoutBtn = popover.querySelector('.profile-logout-btn') as HTMLButtonElement;
    logoutBtn.click();
    fixture.detectChanges();

    expect(authService.isAuthenticated()).toBe(false);
    expect(hostEl.querySelector('#mobile-profile-popover')).toBeNull();
  });

  it('hides mobile bottom navigation when active route sets hideBottomNav data flag', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(NavbarComponent);
    fixture.detectChanges();

    await router.navigate(['/employees/add']);
    fixture.detectChanges();

    const hostEl = fixture.nativeElement as HTMLElement;
    expect(hostEl.querySelector('.bottom-nav')).toBeNull();

    await router.navigate(['/employees']);
    fixture.detectChanges();
    expect(hostEl.querySelector('.bottom-nav')).toBeTruthy();
  });
});
