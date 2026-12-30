import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { vi } from 'vitest';
import { AuthService } from '../../auth/auth.service';
import { SupabaseService } from '../../services/supabase.service';
import { PasswordRecoveryComponent } from './password-recovery.component';

describe('Password recovery', () => {
  const supabase = { sendResetEmail: vi.fn(), resetPassword: vi.fn(), hasRecoverySession: false };
  const auth = { signOut: vi.fn(), notice: { set: vi.fn() } };
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    vi.resetAllMocks();
    supabase.hasRecoverySession = false;
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'forgot-password', component: PasswordRecoveryComponent },
          { path: 'reset-password', component: PasswordRecoveryComponent },
        ]),
        { provide: SupabaseService, useValue: supabase },
        { provide: AuthService, useValue: auth },
      ],
    });
    harness = await RouterTestingHarness.create();
  });

  it('requests a link only for valid emails', async () => {
    const page = await harness.navigateByUrl('/forgot-password', PasswordRecoveryComponent);
    await page.submit();
    expect(supabase.sendResetEmail).not.toHaveBeenCalled();
    const input = harness.routeNativeElement!.querySelector('input')!;
    input.value = 'test@example.com';
    input.dispatchEvent(new Event('input'));
    harness.routeNativeElement!.querySelector('button')!.click();
    await harness.fixture.whenStable();
    expect(supabase.sendResetEmail).toHaveBeenCalledWith('test@example.com');
    expect(page.sent()).toBe(true);
  });

  it('hides password entry for invalid links', async () => {
    await harness.navigateByUrl('/reset-password');
    expect(harness.routeNativeElement?.querySelector('input')).toBeNull();
  });

  it('signs out after setting a new password', async () => {
    supabase.hasRecoverySession = true;
    const page = await harness.navigateByUrl('/reset-password', PasswordRecoveryComponent);
    page.field.setValue('short');
    await page.submit();
    expect(supabase.resetPassword).not.toHaveBeenCalled();
    page.field.setValue('example-password');
    await page.submit();
    expect(supabase.resetPassword).toHaveBeenCalledWith('example-password');
    expect(auth.signOut).toHaveBeenCalledOnce();
  });
});
