import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { HighchartsChartComponent } from 'highcharts-angular';
import type Highcharts from 'highcharts/esm/highcharts';
import type { summarizeQuestion } from './report.model';

@Component({
  selector: 'app-matrix-chart',
  imports: [HighchartsChartComponent],
  template: '<highcharts-chart [options]="options()" />',
  styleUrl: './answer-chart.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MatrixChartComponent {
  readonly rows = input.required<ReturnType<typeof summarizeQuestion>['rows']>();

  readonly options = computed<Highcharts.Options>(() => {
    const rows = this.rows();
    const labels = new Set(rows.flatMap(row => row.bars.map(bar => bar.label)));

    return {
      chart: {
        type: 'bar',
        height: 130 + rows.length * 48,
        style: { fontFamily: 'var(--font-interface)' },
      },
      title: { text: '' },
      credits: { enabled: false },
      exporting: { enabled: false },
      colors: ['#232378', '#00847e', '#db9429', '#8062bc', '#c74761', '#3584bd'],
      xAxis: { categories: rows.map(row => row.label) },
      yAxis: {
        min: 0,
        max: 100,
        reversedStacks: false,
        title: { text: '' },
        labels: { format: '{value}%' },
      },
      tooltip: { pointFormat: '{series.name}: {point.y} ({point.percentage:.0f}%)' },
      plotOptions: {
        bar: {
          animation: false,
          stacking: 'percent',
          maxPointWidth: 30,
          dataLabels: {
            enabled: true,
            filter: { property: 'percentage', operator: '>=', value: 12 },
            format: '{point.percentage:.0f}%',
          },
        },
      },
      series: Array.from(labels, name => ({
        type: 'bar' as const,
        name,
        data: rows.map(row => row.bars.find(bar => bar.label === name)?.count ?? 0),
      })),
    };
  });
}
