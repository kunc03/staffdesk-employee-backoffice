import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ConfirmDialogComponent } from './confirm-dialog.component';

@Component({
  standalone: true,
  imports: [ConfirmDialogComponent],
  template: `
    <app-confirm-dialog
      [open]="open()"
      title="Delete employee?"
      message="This cannot be undone."
      confirmLabel="Delete"
      busyLabel="Deleting..."
      cancelLabel="Cancel"
      [busy]="busy()"
      (confirmed)="confirmCount = confirmCount + 1"
      (cancelled)="cancelCount = cancelCount + 1; open.set(false)"
    />
  `,
})
class TestConfirmHostComponent {
  readonly open = signal(false);
  readonly busy = signal(false);
  confirmCount = 0;
  cancelCount = 0;
}

describe('ConfirmDialogComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestConfirmHostComponent],
    }).compileComponents();
  });

  it('emits confirmed or cancelled and locks interactions while busy', () => {
    const fixture = TestBed.createComponent(TestConfirmHostComponent);
    fixture.detectChanges();

    const hostEl = fixture.nativeElement as HTMLElement;
    expect(hostEl.querySelector('.confirm-dialog')).toBeNull();

    fixture.componentInstance.open.set(true);
    fixture.detectChanges();

    expect(hostEl.querySelector('#confirm-dialog-title')?.textContent?.trim()).toBe(
      'Delete employee?',
    );

    const cancelBtn = hostEl.querySelector('.confirm-actions .btn-secondary') as HTMLButtonElement;
    cancelBtn.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.cancelCount).toBe(1);
    expect(hostEl.querySelector('.confirm-dialog')).toBeNull();

    fixture.componentInstance.open.set(true);
    fixture.componentInstance.busy.set(true);
    fixture.detectChanges();

    const busyConfirmBtn = hostEl.querySelector(
      '.confirm-actions .btn-danger',
    ) as HTMLButtonElement;
    expect(busyConfirmBtn.disabled).toBe(true);
    expect(busyConfirmBtn.textContent).toContain('Deleting...');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    expect(fixture.componentInstance.cancelCount).toBe(1);

    fixture.componentInstance.busy.set(false);
    fixture.detectChanges();
    busyConfirmBtn.click();
    expect(fixture.componentInstance.confirmCount).toBe(1);
  });
});
