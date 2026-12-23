import { Injectable, signal } from '@angular/core';
import { ToastNotification, ToastVariant } from '../models/employee.model';

@Injectable({
  providedIn: 'root',
})
export class NotificationService {
  private nextId = 1;
  private readonly _notifications = signal<ToastNotification[]>([]);
  readonly notifications = this._notifications.asReadonly();

  show(variant: ToastVariant, title: string, message: string, durationMs = 4200): void {
    const id = this.nextId++;
    const toast: ToastNotification = { id, variant, title, message };

    this._notifications.update((items) => [...items, toast]);

    if (durationMs > 0) {
      setTimeout(() => this.dismiss(id), durationMs);
    }
  }

  showEdit(employeeName: string, username: string): void {
    this.show(
      'edit',
      'Employee Updated',
      `Changes for ${employeeName} (@${username}) have been saved.`,
    );
  }

  showDelete(employeeName: string, username: string): void {
    this.show(
      'delete',
      'Delete Action Triggered',
      `Dummy delete action for ${employeeName} (@${username}).`,
    );
  }

  showSuccess(title: string, message: string): void {
    this.show('success', title, message);
  }

  showInfo(title: string, message: string): void {
    this.show('info', title, message);
  }

  dismiss(id: number): void {
    this._notifications.update((items) => items.filter((item) => item.id !== id));
  }

  clear(): void {
    this._notifications.set([]);
  }
}
