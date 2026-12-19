import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Subject, throwError } from 'rxjs';
import { vi } from 'vitest';
import { AuthService } from '../../auth/auth.service';
import { ApiError } from '../../services/api-response.types';
import { LoginPageComponent } from './login-page.component';

describe('Login page', () => {
  const signIn = vi.fn();
  const navigateByUrl = vi.fn();

  beforeEach(() => {
    signIn.mockReset();
    navigateByUrl.mockReset();
    TestBed.configureTestingModule({
      imports: [LoginPageComponent],
      providers: [
        { provide: AuthService, useValue: { signIn, notice: signal('') } },
        provideRouter([]),
      ],
    });
    vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockImplementation(navigateByUrl);
  });

  async function renderPage() {
    const fixture = TestBed.createComponent(LoginPageComponent);
    await fixture.whenStable();
    return fixture;
  }

  it('shows required errors and rejects invalid email before calling the API', async () => {
    const fixture = await renderPage();
    fixture.componentInstance.signIn();
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain('Email is required.');
    expect(element.textContent).toContain('Password is required.');
    fixture.componentInstance.form.setValue({ email: 'invalid', password: 'password' });
    fixture.componentInstance.signIn();
    await fixture.whenStable();
    expect(element.textContent).toContain('Enter a valid email address.');
    expect(signIn).not.toHaveBeenCalled();
  });

  it('disables duplicate submissions and clears the password on success', async () => {
    const response = new Subject<void>();
    signIn.mockReturnValue(response);
    const fixture = await renderPage();
    const page = fixture.componentInstance;
    page.form.setValue({ email: ' owner@example.com ', password: 'strong-password' });
    page.signIn();
    page.signIn();
    await fixture.whenStable();
    const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      'button[type="submit"]',
    )!;
    expect(button.disabled).toBe(true);
    expect(signIn).toHaveBeenCalledTimes(1);
    expect(signIn).toHaveBeenCalledWith({
      email: 'owner@example.com',
      password: 'strong-password',
    });
    response.next();
    response.complete();
    await fixture.whenStable();
    expect(navigateByUrl).toHaveBeenCalledWith('/home');
    expect(page.form.controls.password.value).toBe('');
  });

  it('retains values and permits retry after invalid credentials', async () => {
    signIn.mockReturnValue(
      throwError(() => new ApiError(401, 'Invalid credentials. Please try again.')),
    );
    const fixture = await renderPage();
    const page = fixture.componentInstance;
    page.form.setValue({ email: 'owner@example.com', password: 'wrong-password' });
    page.signIn();
    await fixture.whenStable();
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')?.textContent,
    ).toContain('Invalid credentials. Please try again.');
    expect(page.form.controls.password.value).toBe('wrong-password');
    expect(page.submitting()).toBe(false);
    expect(navigateByUrl).not.toHaveBeenCalled();
  });

  it('toggles password visibility without submitting the form', async () => {
    const fixture = await renderPage();
    const element = fixture.nativeElement as HTMLElement;
    const password = element.querySelector<HTMLInputElement>('#login-password')!;
    const toggle = element.querySelector<HTMLButtonElement>('.password-toggle')!;
    expect(toggle.textContent?.trim()).toBe('Show');
    expect(password.type).toBe('password');
    toggle.click();
    await fixture.whenStable();
    expect(password.type).toBe('text');
    expect(toggle.textContent?.trim()).toBe('Hide');
    expect(signIn).not.toHaveBeenCalled();
  });
});
