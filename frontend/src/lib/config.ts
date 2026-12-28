const rawApiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? "";

export const appConfig = {
  /**
   * Empty string uses the Vite dev server proxy (`/api` -> backend).
   * In production (Vercel), set VITE_API_BASE_URL to the Render backend URL
   * without a trailing slash.
   */
  apiBaseUrl: rawApiBaseUrl.replace(/\/+$/, ""),
  apiPrefix: "/api/v1",
  environment: import.meta.env.VITE_APP_ENV ?? import.meta.env.MODE,
} as const;
