import { Injectable } from '@angular/core';
import { ApiError } from '../services/api-response.types';
import { SupabaseService } from '../services/supabase.service';
import { FormbricksSurveyListResponse, SurveySummary } from './survey.types';

@Injectable({ providedIn: 'root' })
export class SurveyService {
  constructor(private readonly supabase: SupabaseService) {}

  async listSurveys(): Promise<SurveySummary[]> {
    const { data, error } = await this.supabase.getClient().functions.invoke<FormbricksSurveyListResponse>('Formbricks', {
      body: { action: 'list-surveys' },
    });

    if (error) {
      if (error.context instanceof Response) {
        const response = error.context;
        let message = `Survey request failed (${response.status}).`;
        try {
          const body = await response.clone().json() as { message?: unknown };
          if (typeof body.message === 'string' && body.message.trim()) {
            message = body.message;
          }
        } catch {
          // Keep the status message when the server response is not JSON.
        }
        throw new ApiError(response.status, message);
      }

      throw new ApiError(502, error.message || 'Unable to reach the survey service.');
    }

    if (!data || !Array.isArray(data.data)) {
      throw new ApiError(502, 'Formbricks returned an unexpected survey list.');
    }

    return data.data;
  }
}
