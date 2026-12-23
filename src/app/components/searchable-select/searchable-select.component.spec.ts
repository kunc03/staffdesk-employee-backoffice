import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { EMPLOYEE_GROUPS } from '../../data/employee.data';
import { SearchableSelectComponent } from './searchable-select.component';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, SearchableSelectComponent],
  template: `<app-searchable-select [options]="groups" [formControl]="control" />`,
})
class TestHostComponent {
  readonly groups = EMPLOYEE_GROUPS;
  readonly control = new FormControl('');
}

describe('SearchableSelectComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostComponent],
    }).compileComponents();
  });

  it('opens dropdown with search textbox at top and filters 10 group names', () => {
    const fixture = TestBed.createComponent(TestHostComponent);
    fixture.detectChanges();

    const hostEl = fixture.nativeElement as HTMLElement;
    const trigger = hostEl.querySelector('.select-trigger') as HTMLButtonElement;
    trigger.click();
    fixture.detectChanges();

    const optionsBefore = hostEl.querySelectorAll('.dropdown-option');
    expect(optionsBefore.length).toBe(10);

    const searchInput = hostEl.querySelector('.dropdown-search-input') as HTMLInputElement;
    expect(searchInput).toBeTruthy();

    searchInput.value = 'Finance';
    searchInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const optionsAfter = hostEl.querySelectorAll('.dropdown-option');
    expect(optionsAfter.length).toBe(1);
    expect(optionsAfter[0].textContent).toContain('Finance & Accounting');

    (optionsAfter[0] as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(fixture.componentInstance.control.value).toBe('Finance & Accounting');
  });

  it('opens upward with top: auto when trigger is near the bottom of viewport', () => {
    const fixture = TestBed.createComponent(TestHostComponent);
    fixture.detectChanges();

    const hostEl = fixture.nativeElement as HTMLElement;
    const trigger = hostEl.querySelector('.select-trigger') as HTMLButtonElement;

    vi.spyOn(trigger, 'getBoundingClientRect').mockReturnValue({
      top: 620,
      bottom: 662,
      left: 100,
      right: 400,
      width: 300,
      height: 42,
      x: 100,
      y: 620,
      toJSON: () => ({}),
    } as DOMRect);

    trigger.click();
    fixture.detectChanges();

    const panel = hostEl.querySelector('.dropdown-panel') as HTMLElement;
    expect(panel).toBeTruthy();
    expect(panel.classList.contains('open-upward')).toBe(true);
    expect(panel.style.top).toBe('auto');
    expect(panel.style.bottom).toMatch(/^\d+px$/);
  });

  it('keeps opening downward when below space fits comfortably without clipping', () => {
    const fixture = TestBed.createComponent(TestHostComponent);
    fixture.detectChanges();

    const hostEl = fixture.nativeElement as HTMLElement;
    const trigger = hostEl.querySelector('.select-trigger') as HTMLButtonElement;

    // 768 - 536 - 12 = 220px space below -> opens downward cleanly with clamped list height
    vi.spyOn(trigger, 'getBoundingClientRect').mockReturnValue({
      top: 494,
      bottom: 536,
      left: 100,
      right: 400,
      width: 300,
      height: 42,
      x: 100,
      y: 494,
      toJSON: () => ({}),
    } as DOMRect);

    trigger.click();
    fixture.detectChanges();

    const panel = hostEl.querySelector('.dropdown-panel') as HTMLElement;
    expect(panel).toBeTruthy();
    expect(panel.classList.contains('open-upward')).toBe(false);
    expect(panel.style.top).toBe('542px');
  });
});
