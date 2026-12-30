import { TemplateRef, Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideRouter } from '@angular/router';
import { provideState, provideStore } from '@ngrx/store';
import { firstValueFrom } from 'rxjs';
import { vi } from 'vitest';
import { AuthService } from '../auth/auth.service';
import { HomePageComponent } from '../pages/home/home-page.component';
import { SurveyDesignerComponent } from '../pages/survey-designer/survey-designer.component';
import { surveyDesignerFeature } from '../pages/survey-designer/survey-designer.state';
import { SurveyPublishComponent } from '../pages/survey-publish/survey-publish.component';
import { SurveyService } from '../surveys/survey.service';
import { MainHeaderComponent } from './main-header/main-header.component';

const dialogs: [string, Type<unknown>][] = [
  ['signOutConfirmation', MainHeaderComponent],
  ['createSurveyDialog', HomePageComponent],
  ['editSurveyDialog', HomePageComponent],
  ['deleteSurveyDialog', HomePageComponent],
  ['deleteDialog', SurveyDesignerComponent],
  ['leaveDialog', SurveyDesignerComponent],
  ['activationDialog', SurveyPublishComponent],
];

it.each(dialogs)('dismisses %s from the X without confirming', async (name, component) => {
  const survey = { id: 'test', name: 'Test', status: 'draft', environmentId: 'test' };
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      provideStore(),
      provideState(surveyDesignerFeature),
      { provide: AuthService, useValue: { user: () => null } },
      {
        provide: SurveyService,
        useValue: {
          getSurvey: vi.fn().mockResolvedValue(survey),
          listSurveys: vi.fn().mockResolvedValue([survey]),
        },
      },
    ],
  });
  const fixture = TestBed.createComponent(component);
  await fixture.whenStable();
  const node = fixture.debugElement.queryAllNodes((item) => !!item.references[name])[0];
  const template = node.references[name] as TemplateRef<unknown>;
  const dialog = TestBed.inject(MatDialog).open(template, { panelClass: 'compact-dialog' });
  const result = firstValueFrom(dialog.afterClosed());
  await fixture.whenStable();
  document.querySelector<HTMLElement>('.compact-dialog .modal-close mat-icon')!.click();
  expect(await result).toBeFalsy();
  expect(document.querySelector('.compact-dialog')).toBeNull();
});
