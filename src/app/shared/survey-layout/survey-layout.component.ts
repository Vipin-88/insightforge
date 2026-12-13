import { Component, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MainHeaderComponent } from '../main-header/main-header.component';
import { canViewReports, SurveyDetails } from '../../home/survey.types';

@Component({
  selector: 'app-survey-layout',
  imports: [MainHeaderComponent, RouterLink, RouterLinkActive, MatIconModule],
  templateUrl: './survey-layout.component.html',
  styleUrl: './survey-layout.component.css',
})
export class SurveyLayoutComponent {
  readonly canViewReports = canViewReports;
  readonly survey = input<SurveyDetails | null>(null);
}
