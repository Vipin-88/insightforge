import { Injectable } from '@angular/core';
import { ApiError } from '../services/api-response.types';
import { SupabaseService } from '../services/supabase.service';
import { FormbricksSurveyListResponse, SurveySummary } from './survey.types';

@Injectable({ providedIn: 'root' })
export class SurveyService {
  constructor(private readonly supabase: SupabaseService) {}

  async listSurveys(): Promise<SurveySummary[]> {
    const { data, error } = await this.supabase.getClient().functions.invoke<FormbricksSurveyListResponse>('formbricks', {
      body: { action: 'list-surveys' },
    });

    if (error) {
      throw new ApiError(error.context instanceof Response ? error.context.status : 502, 'Unable to load surveys. Please try again.');
    }

    if (!data || !Array.isArray(data.data)) {
      throw new ApiError(502, 'Formbricks returned an unexpected survey list.');
    }

    return data.data;
  }
}
