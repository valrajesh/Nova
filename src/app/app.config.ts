import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideMsalInstance, provideMsalInterceptor, provideMsalGuard, msalInterceptorFn } from '@colruytgroup/msal-angular';
import { environment } from '../environments/environment';

import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(withInterceptors([msalInterceptorFn])),
    provideMsalInstance(environment.msalConfig.client),
    provideMsalInterceptor(environment.msalConfig.interceptor),
    provideMsalGuard(environment.msalConfig.guard)
  ]
};
