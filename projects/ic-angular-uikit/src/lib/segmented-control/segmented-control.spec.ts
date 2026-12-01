import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { UiSegment, UiSegmentedControl } from './segmented-control';

@Component({
  imports: [UiSegmentedControl, UiSegment, ReactiveFormsModule],
  template: `
    <ui-segmented-control id="single" ariaLabel="Thème" iconOnly [(value)]="theme" (selectionChange)="events.push($event)">
      <ui-segment value="light" icon="lucide:sun" label="Clair" />
      <ui-segment value="dark" icon="lucide:moon" label="Sombre" />
      <ui-segment value="system" icon="lucide:monitor" label="Système" disabled />
    </ui-segmented-control>
    <ui-segmented-control id="multi" label="Jours" multiple maxSelected="2" [formControl]="days">
      <ui-segment value="lun">Lun</ui-segment>
      <ui-segment value="mar">Mar</ui-segment>
      <ui-segment value="mer">Mer</ui-segment>
    </ui-segmented-control>
  `,
})
class Host {
  theme = signal<unknown>('light');
  events: unknown[] = [];
  days = new FormControl<string[]>([], { nonNullable: true, validators: Validators.required });
}

describe('UiSegmentedControl', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const inputs = (id: string): HTMLInputElement[] => Array.from(fixture.nativeElement.querySelectorAll(`#${id} input`));
    return { fixture, host: fixture.componentInstance, inputs };
  }

  it('choix unique : radios natifs, icônes seules avec nom accessible et infobulle', () => {
    const { fixture, host, inputs } = setup();
    const radios = inputs('single');
    expect(radios.map((r) => r.type)).toEqual(['radio', 'radio', 'radio']);
    expect(radios[0].name).toBe(radios[1].name);
    expect(radios[0].checked).toBe(true);
    expect(radios[1].getAttribute('aria-label')).toBe('Sombre');
    expect((radios[1].closest('label') as HTMLElement).title).toBe('Sombre');
    expect(radios[2].disabled).toBe(true);
    expect(fixture.nativeElement.querySelector('#single fieldset').getAttribute('aria-label')).toBe('Thème');
    radios[1].click();
    fixture.detectChanges();
    expect(host.theme()).toBe('dark');
    expect(host.events).toEqual(['dark']);
    expect(radios[1].closest('ui-segment')?.classList).toContain('ui-segment--checked');
  });

  it('choix multiple : cases à cocher, ordre des options, maxSelected, required', () => {
    const { fixture, host, inputs } = setup();
    const boxes = inputs('multi');
    expect(boxes.map((b) => b.type)).toEqual(['checkbox', 'checkbox', 'checkbox']);
    expect(host.days.valid).toBe(false);
    expect(fixture.nativeElement.querySelector('#multi legend').textContent).toContain('*');
    boxes[2].click();
    boxes[0].click();
    fixture.detectChanges();
    // Valeur rangée dans l'ordre des options, pas dans l'ordre des clics.
    expect(host.days.value).toEqual(['lun', 'mer']);
    expect(host.days.valid).toBe(true);
    // Limite atteinte : l'option restante est désactivée.
    expect(boxes[1].disabled).toBe(true);
    boxes[2].click();
    fixture.detectChanges();
    expect(host.days.value).toEqual(['lun']);
    expect(boxes[1].disabled).toBe(false);
  });

  it('suit la valeur du formulaire et son état désactivé', () => {
    const { fixture, host, inputs } = setup();
    host.days.setValue(['mar']);
    fixture.detectChanges();
    expect(inputs('multi').map((b) => b.checked)).toEqual([false, true, false]);
    host.days.disable();
    fixture.detectChanges();
    expect((fixture.nativeElement.querySelector('#multi fieldset') as HTMLFieldSetElement).disabled).toBe(true);
  });
});
