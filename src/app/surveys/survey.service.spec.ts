import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { SupabaseService } from '../services/supabase.service';
import { SurveyService } from './survey.service';

it('uses the response offset and ignores duplicates across Formbricks pages', async () => {
  const invoke = vi
    .fn()
    .mockResolvedValueOnce({ data: { data: [{ id: 'a' }, { id: 'b' }], hasMore: true } })
    .mockResolvedValueOnce({ data: { data: [{ id: 'b' }, { id: 'c' }], hasMore: false } });
  TestBed.configureTestingModule({
    providers: [
      { provide: SupabaseService, useValue: { getClient: () => ({ functions: { invoke } }) } },
    ],
  });
  const responses = await TestBed.inject(SurveyService).listResponses('test');
  expect(invoke).toHaveBeenLastCalledWith('Formbricks', {
    body: { action: 'list-responses', surveyId: 'test', skip: 2 },
  });
  expect(responses.map((item) => item.id)).toEqual(['a', 'b', 'c']);
});

it('keeps the status and message from an Edge Function error', async () => {
  const invoke = vi.fn().mockResolvedValue({
    error: {
      context: Response.json({ message: 'Survey not found' }, { status: 404 }),
    },
  });
  TestBed.configureTestingModule({
    providers: [
      { provide: SupabaseService, useValue: { getClient: () => ({ functions: { invoke } }) } },
    ],
  });
  await expect(TestBed.inject(SurveyService).getSurvey('missing')).rejects.toMatchObject({
    code: 404,
    message: 'Survey not found',
  });
});
