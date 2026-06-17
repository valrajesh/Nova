import { MsalConfiguration } from '@colruytgroup/msal-angular';

export interface EnvironmentType {
  msalConfig: MsalConfiguration;
  apiUrl: string;
  environment: string;
  caraBackendBasePath?: string;
  caraNgBasePath?: string;
  clientId: string;
}

