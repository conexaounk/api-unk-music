export {};

declare global {
	interface Env {
	  DB: D1Database;
	  FILES: R2Bucket;
    SUPABASE_URL: string;
    SUPABASE_PUBLISHABLE_KEY: string;
    OPENROUTER_API_KEY?: string;
    CORS_ORIGINS?: string;
  }
}
