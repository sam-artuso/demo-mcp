/**
 * Mock ConfigService for E2E and integration tests
 * Provides all required configuration values for auth and other services
 */
export const createMockConfigService = () => ({
  get: (key: string, defaultValue?: string) => {
    const config: Record<string, string> = {
      // JWT Configuration
      JWT_SECRET: 'test-secret-key-for-testing-only',
      JWT_EXPIRES_IN: '3600',

      // User Allowlist
      ALLOWED_EMAILS: 'test@example.com,admin@test.com',

      // OAuth2 Provider Configuration (mock values for tests)
      OAUTH2_AUTHORIZATION_URL: 'http://localhost/mock/auth',
      OAUTH2_TOKEN_URL: 'http://localhost/mock/token',
      OAUTH2_USER_INFO_URL: 'http://localhost/mock/userinfo',
      OAUTH2_CLIENT_ID: 'test-client-id',
      OAUTH2_CLIENT_SECRET: 'test-client-secret',
      OAUTH2_CALLBACK_URL: 'http://localhost:3000/auth/callback',
      OAUTH2_SCOPE: 'openid email profile',
    }
    return config[key] || defaultValue || ''
  },
})
