import { Pipe, PipeTransform } from '@angular/core';
import { SurveySummary } from '../../surveys/survey.types';

type SurveyStatusFilter = 'all' | 'draft' | 'active';

@Pipe({ name: 'surveyFilter', standalone: true })
export class SurveyFilterPipe implements PipeTransform {
  transform(
    surveys: SurveySummary[],
    statusFilter: SurveyStatusFilter,
    searchText: string,
  ): SurveySummary[] {
    const search = searchText.trim().toLowerCase();

    return surveys.filter((survey) => {
      const status = survey.status?.toLowerCase();
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'draft' && status === 'draft') ||
        (statusFilter === 'active' && status === 'inprogress');
      const matchesSearch = !search || survey.name.toLowerCase().includes(search);

      return matchesStatus && matchesSearch;
    });
  }
}
