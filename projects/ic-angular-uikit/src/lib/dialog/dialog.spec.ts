import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { UiDialog } from './dialog';

// jsdom : <dialog> sans showModal / close.
if (typeof HTMLDialogElement !== 'undefined' && typeof HTMLDialogElement.prototype.showModal !== 'function') {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  };
}

@Component({
  imports: [UiDialog],
  template: `<ui-dialog title="Profil" [(open)]="open" (closed)="reasons.push($event)"><input id="pseudo" /></ui-dialog>`,
})
class Host {
  open = signal(true);
  reasons: string[] = [];
}

describe('UiDialog', () => {
  it('un appui dans le dialogue n’est pas annulé (champs utilisables à la souris)', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const input = fixture.nativeElement.querySelector('#pseudo') as HTMLInputElement;
    const down = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
    input.dispatchEvent(down);
    expect(down.defaultPrevented).toBe(false);
  });

  it('clic commencé et fini sur le fond : fermeture ; commencé dans le contenu : non', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const dialog = fixture.nativeElement.querySelector('dialog') as HTMLDialogElement;
    const input = fixture.nativeElement.querySelector('#pseudo') as HTMLInputElement;
    input.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    dialog.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    fixture.detectChanges();
    expect(fixture.componentInstance.reasons).toEqual([]);
    dialog.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    dialog.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    fixture.detectChanges();
    expect(fixture.componentInstance.reasons).toEqual(['backdrop']);
  });
});
