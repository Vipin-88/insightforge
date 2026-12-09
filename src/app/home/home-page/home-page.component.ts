import { Component, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { AuthService } from '../../auth/auth.service';
import { ApiError } from '../../services/api-response.types';

@Component({
  selector: 'app-home-page',
  imports: [MatButtonModule, MatIconModule],
  templateUrl: './home-page.component.html',
})
export class HomePageComponent {
  readonly signingOut = signal(false);
  readonly error = signal('');
  readonly connectionNotice = signal('Survey workspace is ready to connect to Formbricks.');

  constructor(readonly auth: AuthService) {}

  createSurvey(): void {
    this.connectionNotice.set('Survey creation will be available after the secure Formbricks connection is configured.');
  }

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
