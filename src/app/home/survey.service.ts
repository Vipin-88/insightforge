import { Injectable } from '@angular/core';
import { ApiError } from '../services/api-response.types';
import { SupabaseService } from '../services/supabase.service';
import {
  CreateSurveyRequest,
  FormbricksSurveyCreateResponse,
  FormbricksSurveyDetailsResponse,
  FormbricksSurveyListResponse,
  SurveyDetails,
  SurveySummary,
} from './survey.types';

@Injectable({ providedIn: 'root' })
export class SurveyService {
  constructor(private readonly supabase: SupabaseService) {}

  async listSurveys(): Promise<SurveySummary[]> {
    const { data, error } = await this.supabase.getClient().functions.invoke<FormbricksSurveyListResponse>('Formbricks', {
      body: { action: 'list-surveys' },
    });

    if (error) throw await this.toApiError(error);

    if (!data || !Array.isArray(data.data)) {
      throw new ApiError(502, 'Formbricks returned an unexpected survey list.');
    }

    return data.data;
  }

  async createSurvey(payload: CreateSurveyRequest): Promise<SurveySummary> {
    const { data, error } = await this.supabase.getClient().functions.invoke<FormbricksSurveyCreateResponse>('Formbricks', {
      body: { action: 'create-survey', payload },
    });

    if (error) throw await this.toApiError(error);
    if (!data?.data?.id) {
      throw new ApiError(502, 'Formbricks did not return the created survey.');
    }

    return data.data;
  }

  async getSurvey(surveyId: string): Promise<SurveyDetails> {
    const { data, error } = await this.supabase.getClient().functions.invoke<FormbricksSurveyDetailsResponse>('Formbricks', {
      body: { action: 'get-survey', surveyId },
    });

    if (error) throw await this.toApiError(error);
    if (!data?.data?.id) {
      throw new ApiError(502, 'Formbricks did not return the requested survey.');
    }

    return data.data;
  }

  private async toApiError(error: { context?: unknown; message: string }): Promise<ApiError> {
    if (error.context instanceof Response) {
      const response = error.context;
      let message = `Survey request failed (${response.status}).`;
      try {
        const body = await response.clone().json() as { message?: unknown };
        if (typeof body.message === 'string' && body.message.trim()) message = body.message;
      } catch {
        // Keep the status message when the server response is not JSON.
      }
      return new ApiError(response.status, message);
    }

    return new ApiError(502, error.message || 'Unable to reach the survey service.');
  }
}
