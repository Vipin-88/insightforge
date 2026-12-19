export interface SurveySummary {
  id: string;
  name: string;
  type?: string;
  status?: string;
  updatedAt?: string | null;
  environmentId?: string;
}

export interface FormbricksSurveyListResponse {
  data: SurveySummary[];
}

export interface FormbricksEnvironmentResponse {
  id: string;
}

export interface FormbricksSurveyCreateResponse {
  data: SurveySummary;
}

export interface SurveyQuestion {
  code?: string;
  id: string;
  type?: string;
  headline?: string | Record<string, string> | null;
  required?: boolean;
  [key: string]: unknown;
}

export interface SurveyDetails extends SurveySummary {
  triggers?: { actionClass?: { id: string; name: string } }[];
  createdAt?: string;
  questions?: SurveyQuestion[];
}

export interface FormbricksSurveyDetailsResponse {
  data: SurveyDetails;
}

export interface FormbricksSurveyPublishResponse extends FormbricksSurveyDetailsResponse {
  publicUrl: string;
}

export type SurveyChanges = UpdateSurveyRequest | { name: string } | { status: 'completed' | 'paused' | 'inProgress' };

export interface UpdateSurveyRequest {
  name: string;
  questions: SurveyQuestion[];
}

export interface CreateSurveyRequest {
  environmentId: string;
  name: string;
  status: 'draft';
  type: 'link' | 'app';
  questions: SurveyQuestion[];
}

export function surveyStatusLabel(status?: string): string {
  switch (status?.toLowerCase()) {
    case 'draft': return 'Draft';
    case 'inprogress': return 'In Field';
    case 'paused': return 'Paused';
    case 'completed': return 'Closed';
    default: return status || 'Unknown';
  }
}

export function canViewReports(survey: SurveySummary): boolean {
  return ['inProgress', 'paused', 'completed'].includes(survey.status ?? '');
}

export interface SurveyResponse {
  id: string;
  createdAt: string;
  updatedAt: string;
  finished: boolean;
  data: Record<string, unknown>;
}

export interface SurveyResponsePage {
  data: SurveyResponse[];
  hasMore: boolean;
}
