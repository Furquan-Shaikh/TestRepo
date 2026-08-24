import { ApplicationConfig, importProvidersFrom } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { routes } from './app.routes';
import { provideClientHydration } from '@angular/platform-browser';

import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { FullCalendarModule } from '@fullcalendar/angular';
import { MatNativeDateModule } from '@angular/material/core';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { provideAnimations } from '@angular/platform-browser/animations';
import { provideCharts, withDefaultRegisterables } from 'ng2-charts';

import { jwtInterceptor } from './core/interceptors/jwt.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes, withComponentInputBinding()),
    provideClientHydration(),

    provideAnimations(),

    provideHttpClient(
      withFetch(),
      withInterceptors([jwtInterceptor])
    ),

    importProvidersFrom(
      FullCalendarModule,
      MatNativeDateModule,
      MatSnackBarModule
    ),

    provideCharts(withDefaultRegisterables())
  ]
};