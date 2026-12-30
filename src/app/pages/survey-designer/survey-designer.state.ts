import { createAction, createFeature, createReducer, on, props } from '@ngrx/store';
import { SurveyDetails } from '../../surveys/survey.types';

export const designerOpened = createAction('[Survey Designer] Opened');
export const surveyLoaded = createAction(
  '[Survey Designer] Survey loaded',
  props<{ survey: SurveyDetails }>(),
);
export const surveySaved = createAction(
  '[Survey Designer] Survey saved',
  props<{ survey: SurveyDetails }>(),
);
export const surveySaveStarted = createAction('[Survey Designer] Save started');
export const surveyRequestFailed = createAction(
  '[Survey Designer] Request failed',
  props<{ message: string }>(),
);
export const designerMessagesCleared = createAction('[Survey Designer] Messages cleared');

export const surveyDesignerFeature = createFeature({
  name: 'surveyDesigner',
  reducer: createReducer(
    { survey: null as SurveyDetails | null, loading: false, saving: false, error: '', notice: '' },
    on(designerOpened, () => ({
      survey: null,
      loading: true,
      saving: false,
      error: '',
      notice: '',
    })),
    on(surveyLoaded, (state, { survey }) => ({ ...state, survey, loading: false, error: '' })),
    on(surveySaveStarted, (state) => ({ ...state, saving: true, error: '', notice: '' })),
    on(surveySaved, (state, { survey }) => ({
      ...state,
      survey,
      saving: false,
      notice: 'Changes saved.',
    })),
    on(surveyRequestFailed, (state, { message }) => ({
      ...state,
      loading: false,
      saving: false,
      error: message,
    })),
    on(designerMessagesCleared, (state) => ({ ...state, error: '', notice: '' })),
  ),
});
