import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { HighchartsChartComponent } from 'highcharts-angular';
import type Highcharts from 'highcharts/esm/highcharts';

interface AnswerBar {
  label: string;
  count: number;
  percent: number;
}

@Component({
  selector: 'app-answer-chart',
  imports: [HighchartsChartComponent],
  template: '<highcharts-chart [options]="options()" />',
  styleUrl: './answer-chart.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AnswerChartComponent {
  readonly bars = input.required<AnswerBar[]>();

  readonly options = computed<Highcharts.Options>(() => {
    const bars = this.bars();
    return {
      chart: {
        type: 'column',
        height: 260,
        spacingTop: 44,
        scrollablePlotArea: { minWidth: bars.length * 76 },
        style: { fontFamily: 'var(--font-interface)' },
        animation: false,
      },
      title: { text: '' },
      credits: { enabled: false },
      legend: { enabled: false },
      exporting: { enabled: false },
      xAxis: {
        categories: bars.map(bar => bar.label),
        labels: { step: 1, style: { color: 'var(--black)', fontSize: '13px' } },
        lineWidth: 1,
        lineColor: 'var(--light-gray)',
      },
      yAxis: {
        min: 0,
        max: 100,
        tickInterval: 25,
        title: { text: '' },
        labels: { format: '{value}%', style: { color: 'var(--dim-gray)' } },
        gridLineColor: 'var(--white-smoke)',
      },
      tooltip: { pointFormat: '{point.custom.count} ({point.y}%)' },
      plotOptions: {
        column: {
          animation: false,
          maxPointWidth: 88,
          borderRadius: 2,
          groupPadding: 0.1,
          dataLabels: {
            enabled: true,
            inside: false,
            crop: false,
            overflow: 'allow',
            format: '{point.y}%<br/>({point.custom.count})',
            style: { color: 'var(--black)', textOutline: 'none', fontSize: '13px' },
          },
        },
      },
      series: [{
        type: 'column',
        name: 'Answers',
        color: 'var(--midnight-blue)',
        data: bars.map(bar => ({ y: bar.percent, custom: { count: bar.count } })),
      }],
    };
  });
}
