import { Injectable } from '@angular/core';
import { ApiError } from '../services/api-response.types';
import { SupabaseService } from '../services/supabase.service';
import {
  CreateSurveyRequest,
  FormbricksSurveyCreateResponse,
  FormbricksSurveyDetailsResponse,
  FormbricksEnvironmentResponse,
  FormbricksSurveyListResponse,
  FormbricksSurveyPublishResponse,
  SurveyDetails,
  SurveySummary,
  SurveyResponse,
  SurveyResponsePage,
  SurveyChanges,
} from './survey.types';

@Injectable({ providedIn: 'root' })
export class SurveyService {
  constructor(private readonly supabase: SupabaseService) {}

  async listSurveys(): Promise<SurveySummary[]> {
    const data = await this.callFormbricks<FormbricksSurveyListResponse>({
      action: 'list-surveys',
    });

    if (!data || !Array.isArray(data.data)) {
      throw new ApiError(502, 'Formbricks returned an unexpected survey list.');
    }

    return data.data;
  }

  async listResponses(surveyId: string): Promise<SurveyResponse[]> {
    const responses = new Map<string, SurveyResponse>();
    let skip = 0;
    while (true) {
      const data = await this.callFormbricks<SurveyResponsePage>({
        action: 'list-responses',
        surveyId,
        skip,
      });
      if (!Array.isArray(data?.data) || typeof data.hasMore !== 'boolean') {
        throw new ApiError(502, 'Unexpected response list. Please try again.');
      }
      const previousCount = responses.size;
      for (const response of data.data) responses.set(response.id, response);
      if (!data.hasMore) return Array.from(responses.values());
      if (responses.size === previousCount)
        throw new ApiError(502, 'Unable to load the next page of responses.');
      skip += data.data.length;
    }
  }

  async getEnvironmentId(): Promise<string> {
    const data = await this.callFormbricks<FormbricksEnvironmentResponse>({
      action: 'get-environment',
    });
    if (!data?.id) throw new ApiError(502, 'Formbricks did not return an environment ID.');
    return data.id;
  }

  async createSurvey(payload: CreateSurveyRequest): Promise<SurveySummary> {
    const data = await this.callFormbricks<FormbricksSurveyCreateResponse>({
      action: 'create-survey',
      payload,
    });
    if (!data?.data?.id) {
      throw new ApiError(502, 'Formbricks did not return the created survey.');
    }

    return data.data;
  }

  async getSurvey(surveyId: string): Promise<SurveyDetails> {
    const data = await this.callFormbricks<FormbricksSurveyDetailsResponse>({
      action: 'get-survey',
      surveyId,
    });
    if (data?.data?.id !== surveyId) {
      throw new ApiError(502, 'Formbricks did not return the requested survey.');
    }

    return data.data;
  }

  async updateSurvey(surveyId: string, payload: SurveyChanges): Promise<SurveyDetails> {
    const data = await this.callFormbricks<FormbricksSurveyDetailsResponse>({
      action: 'update-survey',
      surveyId,
      payload,
    });
    if (data?.data?.id !== surveyId) {
      throw new ApiError(502, 'Formbricks did not return the updated survey.');
    }
    if ('status' in payload && data.data.status !== payload.status) {
      throw new ApiError(
        502,
        'Formbricks did not confirm the status change. Refresh to check the study.',
      );
    }

    return data.data;
  }

  async deleteSurvey(surveyId: string): Promise<void> {
    await this.callFormbricks({ action: 'delete-survey', surveyId });
  }

  async publishSurvey(surveyId: string): Promise<FormbricksSurveyPublishResponse> {
    const data = await this.callFormbricks<FormbricksSurveyPublishResponse>({
      action: 'publish-survey',
      surveyId,
    });
    if (data?.data?.id !== surveyId || data.data.status !== 'inProgress' || !data.publicUrl) {
      throw new ApiError(502, 'Formbricks did not return the published survey link.');
    }

    return data;
  }

  async getSurveyLink(surveyId: string): Promise<string> {
    const data = await this.callFormbricks<FormbricksSurveyPublishResponse>({
      action: 'get-survey-link',
      surveyId,
    });
    if (!data?.publicUrl) throw new ApiError(502, 'Formbricks did not return the survey link.');
    return data.publicUrl;
  }

  private async callFormbricks<T>(body: Record<string, unknown>): Promise<T | null> {
    const { data, error } = await this.supabase
      .getClient()
      .functions.invoke<T>('Formbricks', { body });
    if (error) throw await this.toApiError(error);
    return data;
  }

  private async toApiError(error: { context?: unknown; message: string }): Promise<ApiError> {
    if (!(error.context instanceof Response)) {
      return new ApiError(502, error.message || 'Unable to reach the survey service.');
    }

    const response = error.context;
    const fallback = 'Survey request failed (' + response.status + ').';
    const text = await response
      .clone()
      .text()
      .catch(() => '');
    if (!text.trim()) return new ApiError(response.status, fallback);

    try {
      const body = JSON.parse(text);
      const message = [body?.message, body?.error, body?.issues].find(
        (value) => typeof value === 'string' && value,
      );
      return new ApiError(response.status, message || text);
    } catch {
      return new ApiError(response.status, text);
    }
  }
}
