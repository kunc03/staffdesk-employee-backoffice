import { Component, ElementRef, HostListener, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { NotificationService } from '../../services/notification.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.scss',
})
export class NavbarComponent {
  private readonly hostRef = inject(ElementRef<HTMLElement>);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly notificationService = inject(NotificationService);

  readonly currentUser = this.authService.currentUser;
  readonly profileMenuOpen = signal(false);
  readonly hideBottomNav = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      startWith(null),
      map(() => this.hasRouteFlag('hideBottomNav')),
    ),
    { initialValue: this.hasRouteFlag('hideBottomNav') },
  );

  private hasRouteFlag(flagKey: string): boolean {
    let route: typeof this.router.routerState.snapshot.root | null =
      this.router.routerState.snapshot.root;
    while (route) {
      if (route.data[flagKey] === true) {
        return true;
      }
      route = route.firstChild;
    }
    return false;
  }

  toggleProfileMenu(): void {
    this.profileMenuOpen.update((open) => !open);
  }

  closeProfileMenu(): void {
    this.profileMenuOpen.set(false);
  }

  logout(): void {
    this.closeProfileMenu();
    this.authService.logout();
    this.notificationService.showInfo('Signed Out', 'You have been logged out safely.');
    void this.router.navigate(['/login']);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.profileMenuOpen()) {
      return;
    }
    const target = event.target as Node | null;
    if (target && !this.hostRef.nativeElement.contains(target)) {
      this.closeProfileMenu();
    }
  }

  @HostListener('keydown.escape')
  onEscapeKey(): void {
    this.closeProfileMenu();
  }

  @HostListener('window:resize')
  onResize(): void {
    if (window.innerWidth > 768 && this.profileMenuOpen()) {
      this.closeProfileMenu();
    }
  }
}
