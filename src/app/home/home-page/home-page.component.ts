import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { AuthService } from '../../auth/auth.service';
import { ApiError } from '../../services/api-response.types';

@Component({
  selector: 'app-home-page',
  imports: [MatButtonModule],
  templateUrl: './home-page.component.html',
})
export class HomePageComponent {
  readonly auth = inject(AuthService);
  readonly signingOut = signal(false);
  readonly error = signal('');

  async signOut(): Promise<void> {
    if (this.signingOut()) return;
    this.signingOut.set(true);
    this.error.set('');
    try {
      await this.auth.signOut();
    } catch (error) {
      this.error.set(error instanceof ApiError ? error.message : 'Unable to sign out. Please try again.');
    } finally {
      this.signingOut.set(false);
    }
  }
}
