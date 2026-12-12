import { Component, TemplateRef, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../auth/auth.service';
import { ApiError } from '../../services/api-response.types';

@Component({
  selector: 'app-main-header',
  imports: [RouterLink, MatButtonModule, MatDialogModule, MatIconModule],
  templateUrl: './main-header.component.html',
  styleUrl: './main-header.component.css',
})
export class MainHeaderComponent {
  readonly signingOut = signal(false);
  readonly error = signal('');
  private dialogRef: MatDialogRef<unknown> | null = null;

  constructor(readonly auth: AuthService, private readonly dialog: MatDialog) {}

  confirmSignOut(template: TemplateRef<unknown>): void {
    this.error.set('');
    this.dialogRef = this.dialog.open(template, {
      width: '360px',
      maxWidth: 'calc(100vw - 32px)',
      panelClass: 'compact-dialog',
    });
  }

  async signOut(): Promise<void> {
    if (this.signingOut()) return;
    this.signingOut.set(true);
    this.error.set('');
    if (this.dialogRef) this.dialogRef.disableClose = true;
    try {
      await this.auth.signOut();
      this.dialogRef?.close();
    } catch (error) {
      this.error.set(error instanceof ApiError ? error.message : 'Unable to sign out. Please try again.');
    } finally {
      this.signingOut.set(false);
      if (this.dialogRef) this.dialogRef.disableClose = false;
    }
  }
}
