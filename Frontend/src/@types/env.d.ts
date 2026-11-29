declare module '@env' {
  /** Base URL of the Trvyam API including /api/v1, injected at build time from .env files. Never hard-code a production URL. */
  export const API_BASE_URL: string | undefined;
  export const APP_ENV: string | undefined;
}
