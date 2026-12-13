import { Injectable } from '@angular/core';
import { ApiError } from '../services/api-response.types';
import { SupabaseService } from '../services/supabase.service';
import {
  CreateSurveyRequest,
  FormbricksSurveyCreateResponse,
  FormbricksSurveyDetailsResponse,
  FormbricksEnvironmentResponse,
  FormbricksSurveyListResponse,
  FormbricksSurveyLinkResponse,
  FormbricksSurveyPublishResponse,
  SurveyDetails,
  SurveySummary,
  SurveyResponse,
  UpdateSurveyRequest,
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

  async listResponses(surveyId: string): Promise<SurveyResponse[]> {
    const responses = new Map<string, SurveyResponse>();
    let skip = 0;
    while (true) {
      const { data, error } = await this.supabase.getClient().functions.invoke<{
        data: SurveyResponse[];
        hasMore: boolean;
      }>('Formbricks', { body: { action: 'list-responses', surveyId, skip } });
      if (error) throw await this.toApiError(error);
      if (!Array.isArray(data?.data) || typeof data.hasMore !== 'boolean') {
        throw new ApiError(502, 'Unexpected response list. Please try again.');
      }
      const previousCount = responses.size;
      for (const response of data.data) responses.set(response.id, response);
      if (!data.hasMore) return Array.from(responses.values());
      if (responses.size === previousCount) throw new ApiError(502, 'Unable to load the next page of responses.');
      skip += data.data.length;
    }
  }

  async getEnvironmentId(): Promise<string> {
    const { data, error } = await this.supabase.getClient().functions.invoke<FormbricksEnvironmentResponse>('Formbricks', {
      body: { action: 'get-environment' },
    });

    if (error) throw await this.toApiError(error);
    if (!data?.id) throw new ApiError(502, 'Formbricks did not return an environment ID.');
    return data.id;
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

  async updateSurvey(surveyId: string, payload: UpdateSurveyRequest | Pick<UpdateSurveyRequest, 'name'>): Promise<SurveyDetails> {
    const { data, error } = await this.supabase.getClient().functions.invoke<FormbricksSurveyDetailsResponse>('Formbricks', {
      body: { action: 'update-survey', surveyId, payload },
    });

    if (error) throw await this.toApiError(error);
    if (!data?.data?.id) {
      throw new ApiError(502, 'Formbricks did not return the updated survey.');
    }

    return data.data;
  }

  async deleteSurvey(surveyId: string): Promise<void> {
    const { error } = await this.supabase.getClient().functions.invoke('Formbricks', {
      body: { action: 'delete-survey', surveyId },
    });
    if (error) throw await this.toApiError(error);
  }

  async publishSurvey(surveyId: string): Promise<FormbricksSurveyPublishResponse> {
    const { data, error } = await this.supabase.getClient().functions.invoke<FormbricksSurveyPublishResponse>('Formbricks', {
      body: { action: 'publish-survey', surveyId },
    });

    if (error) throw await this.toApiError(error);
    if (!data?.data?.id || !data.publicUrl) {
      throw new ApiError(502, 'Formbricks did not return the published survey link.');
    }

    return data;
  }

  async getSurveyLink(surveyId: string): Promise<string> {
    const { data, error } = await this.supabase.getClient().functions.invoke<FormbricksSurveyLinkResponse>('Formbricks', {
      body: { action: 'get-survey-link', surveyId },
    });

    if (error) throw await this.toApiError(error);
    if (!data?.publicUrl) throw new ApiError(502, 'Formbricks did not return the survey link.');
    return data.publicUrl;
  }

  private async toApiError(error: { context?: unknown; message: string }): Promise<ApiError> {
    if (error.context instanceof Response) {
      const response = error.context;
      let message = `Survey request failed (${response.status}).`;
      try {
        const text = await response.clone().text();
        if (text.trim()) {
          try {
            const body = JSON.parse(text) as { message?: unknown; error?: unknown; issues?: unknown };
            const details = typeof body.message === 'string'
              ? body.message
              : typeof body.error === 'string'
                ? body.error
                : typeof body.issues === 'string'
                  ? body.issues
                  : '';
            message = details || text;
          } catch {
            message = text;
          }
        }
      } catch {
        // Keep the status message when the server response is not JSON.
      }
      return new ApiError(response.status, message);
    }

    return new ApiError(502, error.message || 'Unable to reach the survey service.');
  }
}
