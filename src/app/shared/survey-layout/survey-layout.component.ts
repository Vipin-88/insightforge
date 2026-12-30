import { Component, computed, inject, Injectable, input, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MainHeaderComponent } from '../main-header/main-header.component';
import { canViewReports, SurveySummary } from '../../surveys/survey.types';

@Injectable({ providedIn: 'root' })
class SurveySidebarState {
  readonly collapsed = signal(false);
}

@Component({
  selector: 'app-survey-layout',
  imports: [MainHeaderComponent, RouterLink, RouterLinkActive, MatIconModule],
  templateUrl: './survey-layout.component.html',
  styleUrl: './survey-layout.component.css',
})
export class SurveyLayoutComponent {
  readonly collapsed = inject(SurveySidebarState).collapsed;
  readonly canViewReports = canViewReports;
  readonly survey = input<SurveySummary | null>(null);
  readonly loading = input(false);
  readonly loadingMessage = input.required<string>();

  // Keep the title and navigation visible during a tab change without caching answers.
  private readonly routeId = inject(ActivatedRoute).snapshot.paramMap.get('id');
  private readonly router = inject(Router);
  private readonly navigation = this.router.currentNavigation() ?? this.router.lastSuccessfulNavigation();
  private readonly previousSurvey = this.navigation?.extras.info as SurveySummary | undefined;
  readonly headerSurvey = computed(() => {
    if (this.survey()) return this.survey();
    return this.previousSurvey?.id === this.routeId ? this.previousSurvey : null;
  });
}
