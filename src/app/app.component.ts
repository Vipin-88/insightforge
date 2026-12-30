import { Component, inject } from '@angular/core';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { LoaderService } from './services/loader.service';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, MatProgressBarModule],
  styleUrl: './app.component.css',
  templateUrl: './app.component.html',
})
export class App {
  readonly loading = inject(LoaderService).loading;
}
