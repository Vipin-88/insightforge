import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { MainHeaderComponent } from '../../shared/main-header/main-header.component';
import { ToastService } from '../../services/toast.service';
import { ApiError } from '../../services/api-response.types';
import { AuthService } from '../../auth/auth.service';

@Component({
  selector: 'app-profile',
  imports: [
    DatePipe,
    MainHeaderComponent,
    MatButtonModule,
    MatIconModule,
    ReactiveFormsModule,
    RouterLink,
  ],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfileComponent {
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly builder = inject(FormBuilder).nonNullable;

  readonly user = this.auth.user;
  readonly initials = computed(() =>
    this.user()
      ?.name.split(/\s+/)
      .slice(0, 2)
      .map((word) => word.charAt(0))
      .join('')
      .toUpperCase(),
  );
  readonly photo = signal(this.user()?.avatarUrl ?? '');
  readonly photoFailed = signal(false);
  readonly saving = signal<'profile' | 'password' | null>(null);
  readonly profileError = signal('');
  readonly passwordError = signal('');
  readonly profile = this.builder.group({
    name: [this.user()?.name ?? '', [Validators.required, Validators.pattern(/\S/)]],
    email: [this.user()?.email ?? '', [Validators.required, Validators.email]],
    avatarUrl: [
      this.photo(),
      (control: AbstractControl<string>) => {
        if (!control.value) return null;
        try {
          const url = new URL(control.value);
          return url.protocol === 'https:' && !url.username && !url.password
            ? null
            : { invalidUrl: true };
        } catch {
          return { invalidUrl: true };
        }
      },
    ],
  });
  readonly password = this.builder.group(
    {
      current: ['', Validators.required],
      next: ['', Validators.required],
      confirm: ['', Validators.required],
    },
    {
      validators: (group) => (group.value.next === group.value.confirm ? null : { mismatch: true }),
    },
  );

  previewPhoto(): void {
    const control = this.profile.controls.avatarUrl;
    this.photoFailed.set(false);
    this.photo.set(control.valid ? control.value.trim() : '');
  }

  resetProfile(): void {
    const user = this.user();
    if (!user) return;
    this.profile.reset({ name: user.name, email: user.email, avatarUrl: user.avatarUrl });
    this.previewPhoto();
    this.profileError.set('');
  }

  async saveProfile(): Promise<void> {
    this.profile.markAllAsTouched();
    if (this.profile.invalid || this.saving()) return;
    this.saving.set('profile');
    this.profileError.set('');
    try {
      const updated = await this.auth.updateProfile(this.profile.getRawValue());
      this.resetProfile();
      this.toast.show(
        updated.pendingEmail ? 'Check your email to confirm the change.' : 'Profile saved.',
        'success',
      );
    } catch (error) {
      this.profileError.set(
        error instanceof ApiError ? error.message : 'Could not save your profile. Try again.',
      );
    } finally {
      this.saving.set(null);
    }
  }

  async changePassword(): Promise<void> {
    this.password.markAllAsTouched();
    if (this.password.invalid || this.saving()) return;
    this.saving.set('password');
    this.passwordError.set('');
    try {
      const { current, next } = this.password.getRawValue();
      await this.auth.changePassword(current, next);
      this.password.reset();
      this.toast.show('Password updated.', 'success');
    } catch (error) {
      this.passwordError.set(
        error instanceof ApiError ? error.message : 'Could not change your password. Try again.',
      );
    } finally {
      this.saving.set(null);
    }
  }
}
