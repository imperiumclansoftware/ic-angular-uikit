import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { UiAvatar, UiAvatarGroup, avatarColorIndex, avatarInitials } from './avatar';

@Component({
  imports: [UiAvatar, UiAvatarGroup],
  template: `
    <ui-avatar id="a" name="Ada Lovelace" status="online" />
    <ui-avatar id="img" name="Linus" [src]="src()" />
    <ui-avatar id="deco" name="Grace" decorative />
    <ui-avatar id="anon" />
    <ui-avatar-group id="g" label="Participants" [users]="users" [max]="2" />
    <ui-avatar-group id="g2" [users]="users.slice(0, 3)" [max]="2" />
  `,
})
class Host {
  src = signal<string | null>('/avatars/linus.webp');
  users = [{ name: 'Ada' }, { name: 'Linus' }, { name: 'Grace' }, { name: 'Alan' }, { name: 'Margaret' }];
}

describe('UiAvatar', () => {
  it('initiales et teinte stables', () => {
    expect(avatarInitials('Ada Lovelace')).toBe('AL');
    expect(avatarInitials('jean-luc picard')).toBe('JP');
    expect(avatarInitials('  élodie ')).toBe('É');
    expect(avatarInitials('')).toBe('?');
    expect(avatarColorIndex('Ada')).toBe(avatarColorIndex(' ada '));
    expect(avatarColorIndex('Ada')).toBeGreaterThanOrEqual(0);
    expect(avatarColorIndex('Ada')).toBeLessThan(8);
  });

  it('nom accessible avec statut, image puis repli sur les initiales, décoratif', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const a = el.querySelector('#a') as HTMLElement;
    expect(a.getAttribute('role')).toBe('img');
    expect(a.getAttribute('aria-label')).toBe('Ada Lovelace, en ligne');
    expect(a.textContent?.trim()).toBe('AL');
    const img = el.querySelector('#img img') as HTMLImageElement;
    expect(img.getAttribute('alt')).toBe('');
    expect(img.getAttribute('referrerpolicy')).toBe('no-referrer');
    img.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(el.querySelector('#img img')).toBeNull();
    expect(el.querySelector('#img')?.textContent?.trim()).toBe('L');
    // Nouvelle image : nouvel essai.
    fixture.componentInstance.src.set('/avatars/linus-2.webp');
    fixture.detectChanges();
    expect(el.querySelector('#img img')).not.toBeNull();
    expect(el.querySelector('#deco')?.getAttribute('aria-hidden')).toBe('true');
    expect(el.querySelector('#deco')?.getAttribute('role')).toBeNull();
    expect(el.querySelector('#anon')?.getAttribute('aria-label')).toBe('Utilisateur');
    expect(el.querySelector('#anon svg')).not.toBeNull();
  });

  it('groupe : « +N », résumé accessible ; un seul dépassement est affiché plutôt que « +1 »', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const g = el.querySelector('#g') as HTMLElement;
    expect(g.querySelectorAll('ui-avatar').length).toBe(2);
    expect(g.querySelector('.ui-avatar-group__more')?.textContent?.trim()).toBe('+3');
    expect(g.getAttribute('aria-label')).toBe('Participants (5) : Ada, Linus et 3 autres');
    const g2 = el.querySelector('#g2') as HTMLElement;
    expect(g2.querySelectorAll('ui-avatar').length).toBe(3);
    expect(g2.querySelector('.ui-avatar-group__more')).toBeNull();
    expect(g2.getAttribute('aria-label')).toBe('Utilisateurs (3) : Ada, Linus et Grace');
  });
});
