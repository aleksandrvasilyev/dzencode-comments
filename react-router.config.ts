import type { Config } from "@react-router/dev/config";

export default {
  // Pure client-side SPA: the app talks to the NestJS API over REST + WebSocket.
  ssr: false,
  future: {
    v8_middleware: true,
    v8_passThroughRequests: true,
    v8_splitRouteModules: true,
    v8_trailingSlashAwareDataRequests: true,
    v8_viteEnvironmentApi: true,
  },
} satisfies Config;
