import { ApiAuthService } from './apiAuthService';
import { DemoAuthService } from './demoAuthService';
import type { AuthConfig, IAuthService } from './types';

function getAuthConfig(): AuthConfig {
  return {
    username: import.meta.env.VITE_AUTH_USERNAME ?? '',
    password: import.meta.env.VITE_AUTH_PASSWORD ?? '',
    apiBaseUrl: import.meta.env.VITE_API_BASE_URL,
  };
}

let authServiceInstance: IAuthService | null = null;
let demoServiceInstance: DemoAuthService | null = null;

export function getAuthService(): IAuthService {
  if (authServiceInstance) return authServiceInstance;

  const config = getAuthConfig();
  const provider = import.meta.env.VITE_AUTH_PROVIDER ?? 'demo';

  if (provider === 'api') {
    authServiceInstance = new ApiAuthService(config);
  } else {
    demoServiceInstance = new DemoAuthService(config);
    authServiceInstance = demoServiceInstance;
  }

  return authServiceInstance;
}

export function getDemoAuthService(): DemoAuthService | null {
  getAuthService();
  return demoServiceInstance;
}

export type { IAuthService };
