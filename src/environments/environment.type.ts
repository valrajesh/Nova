// src/environments/environment.type.ts
import { MsalConfiguration } from '@colruytgroup/msal-angular';

export type Environment = {
  msalConfig: MsalConfiguration;
  apiUrl: string;
};
