import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { AuthService } from '../../auth/auth.service';
import { ToastService } from '../../services/toast.service';
import { ProfileComponent } from './profile.component';

describe('My profile', () => {
  const account = { name: 'Alex Ray', email: 'alex@example.com', avatarUrl: '' };
  const user = signal(account);
  const changePassword = vi.fn();
  const updateProfile = vi.fn();

  beforeEach(() => {
    vi.resetAllMocks();
    user.set(account);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { user, updateProfile, changePassword } },
        { provide: ToastService, useValue: { show: vi.fn() } },
      ],
    });
  });

  it('links the header to the profile page and reflects saved account changes', async () => {
    const fixture = TestBed.createComponent(ProfileComponent);
    await fixture.whenStable();
    const link = fixture.nativeElement.querySelector('.profile-link');
    expect(link.getAttribute('href')).toBe('/profile');
    expect(link.textContent).toContain('Alex Ray');
    const profile = fixture.componentInstance;
    updateProfile.mockImplementation((details) => {
      user.set(details);
      return details;
    });
    profile.profile.controls.name.setValue('Alex Lee');
    await profile.saveProfile();
    await fixture.whenStable();
    expect(link.textContent).toContain('Alex Lee');
    expect(profile.profile.pristine).toBe(true);
  });

  it('rejects mismatched passwords and clears them after success', async () => {
    const page = TestBed.createComponent(ProfileComponent).componentInstance;
    page.password.setValue({ current: 'old', next: 'new', confirm: 'wrong' });
    await page.changePassword();
    expect(changePassword).not.toHaveBeenCalled();
    page.password.controls.confirm.setValue('new');
    await page.changePassword();
    expect(changePassword).toHaveBeenCalledWith('old', 'new');
    expect(page.password.getRawValue()).toEqual({ current: '', next: '', confirm: '' });
  });

  it('rejects empty names and insecure image links', async () => {
    const page = TestBed.createComponent(ProfileComponent).componentInstance;
    page.profile.patchValue({ name: '  ', avatarUrl: 'http://example.com/a.png' });
    await page.saveProfile();
    expect(page.profile.controls.name.invalid).toBe(true);
    expect(page.profile.controls.avatarUrl.invalid).toBe(true);
    expect(updateProfile).not.toHaveBeenCalled();
  });
});
