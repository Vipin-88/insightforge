import { Component, DestroyRef, ElementRef, Signal, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../auth/auth.service';
import { ApiError } from '../../services/api-response.types';

@Component({
  selector: 'app-login-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
  ],
  templateUrl: './login-page.component.html',
  styleUrl: './login-page.component.css',
})
export class LoginPageComponent {
  private readonly emailInput = viewChild<ElementRef<HTMLInputElement>>('emailInput');
  private readonly passwordInput = viewChild<ElementRef<HTMLInputElement>>('passwordInput');

  readonly form: FormGroup<{
    email: FormControl<string>;
    password: FormControl<string>;
  }>;
  readonly submitting = signal(false);
  readonly passwordVisible = signal(false);
  readonly error = signal('');
  readonly notice: Signal<string>;

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly auth: AuthService,
    private readonly router: Router,
    private readonly destroyRef: DestroyRef,
  ) {
    this.form = this.formBuilder.nonNullable.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required],
    });
    this.notice = this.auth.notice;
    this.form.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.error.set(''));
  }

  signIn(): void {
    if (this.submitting()) return;
    this.form.controls.email.setValue(this.form.controls.email.value.trim());
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      const firstInvalidInput = this.form.controls.email.invalid
        ? this.emailInput()
        : this.passwordInput();
      firstInvalidInput?.nativeElement.focus();
      return;
    }
    this.error.set('');
    this.submitting.set(true);
    this.auth
      .signIn(this.form.getRawValue())
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.submitting.set(false)),
      )
      .subscribe({
        next: () => {
          this.form.controls.password.reset();
          void this.router.navigateByUrl('/home');
        },
        error: (error: unknown) =>
          this.error.set(
            error instanceof ApiError ? error.message : 'Unable to sign in. Please try again.',
          ),
      });
  }
}
