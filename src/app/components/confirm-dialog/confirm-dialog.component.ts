import { Component, HostListener, input, output } from '@angular/core';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  templateUrl: './confirm-dialog.component.html',
})
export class ConfirmDialogComponent {
  readonly open = input<boolean>(false);
  readonly title = input<string>('Confirm action');
  readonly message = input<string>('');
  readonly confirmLabel = input<string>('Confirm');
  readonly busyLabel = input<string>('Processing...');
  readonly cancelLabel = input<string>('Cancel');
  readonly confirmVariant = input<'danger' | 'primary'>('danger');
  readonly busy = input<boolean>(false);
  readonly titleId = input<string>('confirm-dialog-title');

  readonly confirmed = output<void>();
  readonly cancelled = output<void>();

  onConfirm(): void {
    if (this.busy()) {
      return;
    }
    this.confirmed.emit();
  }

  onCancel(): void {
    if (this.busy()) {
      return;
    }
    this.cancelled.emit();
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.open() && !this.busy()) {
      this.onCancel();
    }
  }
}
