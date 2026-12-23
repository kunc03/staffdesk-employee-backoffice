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

  it('displays formatted datetime, blocks future dates/hours, and updates FormControl on day and time selection', () => {
    const fixture = TestBed.createComponent(TestDatetimeHostComponent);
    fixture.detectChanges();

    const hostEl = fixture.nativeElement as HTMLElement;
    const trigger = hostEl.querySelector('.picker-trigger') as HTMLButtonElement;
    expect(trigger.textContent).toContain('10 Dec 2026, 09:15');

    trigger.click();
    fixture.detectChanges();

    const hourSelect = hostEl.querySelector('[aria-label="Hour"]') as HTMLSelectElement;
    const minuteSelect = hostEl.querySelector('[aria-label="Minute"]') as HTMLSelectElement;
    expect(hourSelect).toBeTruthy();
    expect(minuteSelect).toBeTruthy();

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

    hourSelect.value = '14';
    hourSelect.dispatchEvent(new Event('change'));
    minuteSelect.value = '45';
    minuteSelect.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(fixture.componentInstance.control.value).toBe('2026-12-15T14:45');

    const day23 = Array.from(hostEl.querySelectorAll('.day-cell')).find(
      (btn) => !btn.classList.contains('is-outside') && btn.textContent?.trim() === '23',
    ) as HTMLButtonElement;
    day23.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.control.value).toBe('2026-12-23T10:30');

    const hour15Option = Array.from(
      (hostEl.querySelector('[aria-label="Hour"]') as HTMLSelectElement).options,
    ).find((opt) => opt.value === '15');
    expect(hour15Option?.disabled).toBe(true);

    const doneBtn = hostEl.querySelector('.footer-done') as HTMLButtonElement;
    doneBtn.click();
    fixture.detectChanges();
    expect(hostEl.querySelector('.picker-popover')).toBeNull();
  });
});
