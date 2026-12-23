import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { DatetimePickerComponent } from './datetime-picker.component';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, DatetimePickerComponent],
  template: `<app-datetime-picker [maxDateTime]="maxDate" [formControl]="control" />`,
})
class TestDatetimeHostComponent {
  maxDate = '2026-12-23T10:30';
  readonly control = new FormControl('2026-12-10T09:15');
}

describe('DatetimePickerComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestDatetimeHostComponent],
    }).compileComponents();
  });

  it('displays formatted date, hides time column, disables future dates, and updates FormControl on day selection', () => {
    const fixture = TestBed.createComponent(TestDatetimeHostComponent);
    fixture.detectChanges();

    const hostEl = fixture.nativeElement as HTMLElement;
    const trigger = hostEl.querySelector('.picker-trigger') as HTMLButtonElement;
    expect(trigger.textContent).toContain('10 Dec 2026');
    expect(trigger.textContent).not.toContain('09:15');

    trigger.click();
    fixture.detectChanges();

    expect(hostEl.querySelector('.time-pane')).toBeNull();

    const dayCells = Array.from(hostEl.querySelectorAll('.day-cell')) as HTMLButtonElement[];
    const day28 = dayCells.find(
      (btn) => !btn.classList.contains('is-outside') && btn.textContent?.trim() === '28',
    );
    expect(day28?.disabled).toBe(true);

    const day15 = dayCells.find(
      (btn) => !btn.classList.contains('is-outside') && btn.textContent?.trim() === '15',
    );
    expect(day15).toBeTruthy();

    day15!.click();
    fixture.detectChanges();

    expect(fixture.componentInstance.control.value).toBe('2026-12-15T09:15');
  });
});
