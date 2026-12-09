export interface SurveySummary {
  id: string;
  name: string;
  type?: string;
  status?: string;
  updatedAt?: string;
}

export interface FormbricksSurveyListResponse {
  data: SurveySummary[];
}
