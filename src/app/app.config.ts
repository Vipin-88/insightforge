import {
  ApplicationConfig,
  inject,
  isDevMode,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
  provideZonelessChangeDetection,
} from '@angular/core';
import { loaderInterceptor } from './services/loader.service';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { provideEffects } from '@ngrx/effects';
import { provideState, provideStore } from '@ngrx/store';
import { provideStoreDevtools } from '@ngrx/store-devtools';
import { provideHighcharts } from 'highcharts-angular';

import { routes } from './app.routes';
import { AuthService } from './auth/auth.service';
import { authFeature } from './auth/state/auth.state';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZonelessChangeDetection(),
    provideRouter(routes),
    provideHttpClient(withInterceptors([loaderInterceptor])),
    provideStore(
      {},
      {
        runtimeChecks: {
          strictStateImmutability: true,
          strictActionImmutability: true,
          strictStateSerializability: true,
          strictActionSerializability: true,
        },
      },
    ),
    provideEffects(),
    provideState(authFeature),
    provideAppInitializer(() => inject(AuthService).restoreSession()),
    ...(isDevMode() ? [provideStoreDevtools({ maxAge: 25, name: 'InsightForge' })] : []),
    provideHighcharts({
      instance: () => import('highcharts/esm/highcharts').then((module) => module.default),
      modules: () => [
        import('highcharts/esm/modules/exporting'),
        import('highcharts/esm/modules/accessibility'),
      ],
      options: {
        lang: { decimalPoint: ',', thousandsSep: '.' },
        time: { timezone: 'Europe/Berlin' },
        exporting: { fallbackToExportServer: false },
      },
    }),
  ],
};
