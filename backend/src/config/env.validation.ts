const REQUIRED_IN_PRODUCTION = ['DATABASE_URL', 'CAPTCHA_SECRET'] as const;

export function validateEnv(
  config: Record<string, unknown>,
): Record<string, unknown> {
  if ((config.NODE_ENV ?? 'development') === 'production') {
    const missing = REQUIRED_IN_PRODUCTION.filter((key) => !config[key]);
    if (missing.length > 0) {
      throw new Error(
        `Missing required environment variables in production: ${missing.join(', ')}`,
      );
    }
  }

  if (!config.DATABASE_URL) {
    throw new Error('DATABASE_URL is required to connect to PostgreSQL.');
  }

  return config;
}
