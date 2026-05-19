import {ApplicationConfig, provideBrowserGlobalErrorListeners} from '@angular/core';
import {provideHttpClient, withInterceptors} from '@angular/common/http';
import {msalInterceptorFn, provideMsalInstance, provideMsalInterceptor} from '@colruytgroup/msal-angular';
import {environment} from '../environments/environment';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withInterceptors([msalInterceptorFn])),
    provideMsalInstance(environment.msalConfig.client),
    provideMsalInterceptor(environment.msalConfig.interceptor),
  ]
};
