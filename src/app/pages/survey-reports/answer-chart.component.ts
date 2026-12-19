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
    const shortLabels = bars.every(bar => bar.label.length <= 12);
    const useColumns = shortLabels && bars.length <= 11;
    const horizontalHeight = bars.length * 36 + 32;
    const columnWidth = bars.every(bar => bar.label.length <= 2) ? 56 : 104;
    return {
      chart: {
        type: 'column',
        inverted: !useColumns,
        height: useColumns ? 240 : horizontalHeight,
        spacingTop: useColumns ? 44 : 10,
        spacingRight: useColumns ? 12 : 96,
        style: { fontFamily: 'var(--font-interface)' },
        animation: false,
      },
      responsive: {
        rules: [{
          condition: { maxWidth: bars.length * columnWidth },
          chartOptions: {
            chart: { inverted: true, height: horizontalHeight, spacingTop: 10, spacingRight: 96 },
            plotOptions: { column: { dataLabels: { format: '{point.custom.count} ({point.y}%)' } } },
          },
        }],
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
      yAxis: { min: 0, max: 100, visible: false },
      tooltip: { enabled: false },
      plotOptions: {
        column: {
          animation: false,
          maxPointWidth: 64,
          groupPadding: 0.1,
          dataLabels: {
            enabled: true,
            inside: false,
            crop: false,
            overflow: 'allow',
            format: useColumns ? '{point.y}%<br/>({point.custom.count})' : '{point.custom.count} ({point.y}%)',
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
