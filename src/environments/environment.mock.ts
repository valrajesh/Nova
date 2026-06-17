import { EnvironmentType } from "./environment.type";

const CARABOT_SVC_REST_PATH = `https://test-carabot-svc.colruyt.int/api/v1`;

export const environment: EnvironmentType = {
  apiUrl: '/api',
  environment:'dev',
  clientId: '00c98dc5-a3c6-46fb-ab6d-e10c47f03f95',
  msalConfig: {
    client: {
      auth: {
        clientId: '00c98dc5-a3c6-46fb-ab6d-e10c47f03f95',
        authority: 'https://login.microsoftonline.com/c0c5d583-1daf-41b8-b2f9-3590cb8a3856',
      },
    },
    interceptor: {
      protectedResourceMap: {
        '/api/*': [
          'api://00c98dc5-a3c6-46fb-ab6d-e10c47f03f95/default',
          'offline_access', // include if you need refresh token scope
        ],
      },
    },
  },
};
