import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { SupabaseService } from '../../services/supabase.service';
import { AuthService } from '../../auth/auth.service';

@Component({
  selector: 'app-password-recovery',
  imports: [ReactiveFormsModule, RouterLink, MatButtonModule],
  templateUrl: './password-recovery.component.html',
})
export class PasswordRecoveryComponent {
  readonly supabase = inject(SupabaseService);
  private readonly auth = inject(AuthService);
  readonly resetting = inject(ActivatedRoute).snapshot.routeConfig?.path === 'reset-password';
  readonly field = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, this.resetting ? Validators.minLength(8) : Validators.email],
  });
  readonly form = new FormGroup({ value: this.field });
  readonly busy = signal(false);
  readonly sent = signal(false);
  readonly error = signal('');

  async submit(): Promise<void> {
    this.field.markAsTouched();
    if (this.field.invalid || this.busy() || this.sent()) return;
    if (this.resetting && !this.supabase.hasRecoverySession) return;
    this.busy.set(true);
    this.error.set('');
    try {
      if (this.resetting) {
        await this.supabase.resetPassword(this.field.value);
        this.field.reset();
        await this.auth.signOut();
        this.auth.notice.set('Password updated. Sign in with your new password.');
      } else {
        await this.supabase.sendResetEmail(this.field.value);
        this.sent.set(true);
      }
    } catch {
      this.error.set(
        this.resetting
          ? 'Could not update your password. Try a different password or request a fresh link.'
          : 'Could not send the reset email. Please try again later.',
      );
    } finally {
      this.busy.set(false);
    }
  }
}
