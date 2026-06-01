const toInt = (value: string | undefined, fallback: number): number => {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export interface AppConfig {
  env: string;
  port: number;
  corsOrigins: string[];
  captcha: {
    secret: string;
    ttlSeconds: number;
  };
  redis: {
    host: string;
    port: number;
  };
  cache: {
    ttlSeconds: number;
  };
  uploads: {
    dir: string;
    maxTextFileBytes: number;
    imageMaxWidth: number;
    imageMaxHeight: number;
  };
}

export const configuration = (): AppConfig => ({
  env: process.env.NODE_ENV ?? 'development',
  port: toInt(process.env.PORT, 3000),
  corsOrigins: (process.env.CORS_ORIGIN ?? 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  captcha: {
    secret: process.env.CAPTCHA_SECRET ?? 'insecure-dev-captcha-secret',
    ttlSeconds: toInt(process.env.CAPTCHA_TTL_SECONDS, 300),
  },
  redis: {
    host: process.env.REDIS_HOST ?? '127.0.0.1',
    port: toInt(process.env.REDIS_PORT, 6379),
  },
  cache: {
    ttlSeconds: toInt(process.env.CACHE_TTL_SECONDS, 30),
  },
  uploads: {
    dir: process.env.UPLOAD_DIR ?? 'uploads',
    maxTextFileBytes: toInt(process.env.MAX_TEXT_FILE_BYTES, 100 * 1024),
    imageMaxWidth: toInt(process.env.IMAGE_MAX_WIDTH, 320),
    imageMaxHeight: toInt(process.env.IMAGE_MAX_HEIGHT, 240),
  },
});

export type ConfigKey = keyof AppConfig;
