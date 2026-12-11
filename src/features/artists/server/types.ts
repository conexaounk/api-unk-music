export interface D1Result<T> {
  results: T[];
  success: boolean;
  meta?: { changes?: number };
}

export interface D1Statement {
  bind(...values: (string | number | null)[]): D1Statement;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<D1Result<T>>;
  run(): Promise<D1Result<unknown>>;
}

export interface D1Database {
  prepare(query: string): D1Statement;
  batch<T = unknown>(statements: D1Statement[]): Promise<D1Result<T>[]>;
}

export interface R2ObjectBody {
  body: ReadableStream<Uint8Array>;
  size: number;
  httpMetadata?: { contentType?: string };
}

export interface R2Bucket {
  get(key: string): Promise<R2ObjectBody | null>;
  put(
    key: string,
    value: ArrayBuffer | ArrayBufferView | ReadableStream | string | Blob,
    options?: { httpMetadata?: { contentType?: string } },
  ): Promise<unknown>;
  delete?(key: string): Promise<void>;
}

export interface ArtistWorkerEnv {
  DB: D1Database;
  ARTIST_FILES: R2Bucket;
  DJ_PRESSKIT: R2Bucket;
  LOGIN_AUDIO: R2Bucket;
  SUPABASE_URL?: string;
  SUPABASE_PUBLISHABLE_KEY?: string;
  VITE_SUPABASE_ANON_KEY?: string;
  SERVICE_URL_HERMESAGENT?: string;
  SERVICE_USER_HERMESAGENT?: string;
  SERVICE_PASSWORD_HERMESAGENT?: string;
  OPENROUTER_API_KEY?: string;
  CORS_ORIGINS?: string;
}

export interface PagesFunctionContext {
  request: Request;
  env: ArtistWorkerEnv;
  params: Record<string, string | string[]>;
}
