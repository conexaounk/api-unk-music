export {};

declare global {
  interface Env {
    DB: D1Database;
    ARTIST_FILES: R2Bucket;
    DJ_PRESSKIT: R2Bucket;
    LOGIN_AUDIO: R2Bucket;
    SUPABASE_URL: string;
    SUPABASE_PUBLISHABLE_KEY: string;
    OPENROUTER_API_KEY?: string;
    CORS_ORIGINS?: string;
  }
}
