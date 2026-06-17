import { EnvironmentType } from "./environment.type";

const ENV = '${env}';
const URL_ENV = 'test';
const URL_SEP_COLRUYT_INT = '-';
const VERSION = '${version}';
const clientId = '00c98dc5-a3c6-46fb-ab6d-e10c47f03f95';
const DOMAIN = '.colruyt.int';
const CARABOT_SVC_REST_PATH = `https://${URL_ENV}-carabot-svc${DOMAIN}/api/v1`;

export const environment : EnvironmentType = {
  apiUrl: '/api',
  environment: 'dev',
  clientId: clientId,
  caraBackendBasePath: CARABOT_SVC_REST_PATH,
  msalConfig: {
    client: {
      auth: {
        clientId: clientId,
        authority: 'https://login.microsoftonline.com/c0c5d583-1daf-41b8-b2f9-3590cb8a3856',
      },
    },
    interceptor: {
      protectedResourceMap: {
        [`${CARABOT_SVC_REST_PATH}/*`]: [
          `api://${clientId}/default`,
          'offline_access', // include if you need refresh token scope
        ],
      },
    },
  },

}
