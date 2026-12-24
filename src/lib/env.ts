/**
 * Environment validation.
 *
 * Intentionally does not throw at import time. Call `requirePublicEnv()` /
 * `requireServerEnv()` at the point where the value is actually needed, so
 * that `next build`, typecheck, lint and unit tests can run with no env
 * present and fail clearly at runtime instead.
 */

export type PublicEnv = {
  supabaseUrl: string;
  supabasePublishableKey: string;
  appUrl: string;
};

export type ServerEnv = {
  supabaseServiceRoleKey: string;
};

function missing(keys: string[]): string {
  return `Missing required environment variable(s): ${keys.join(", ")}. See .env.example.`;
}

export function getPublicEnv(): PublicEnv {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabasePublishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;

  const missingKeys: string[] = [];
  if (!supabaseUrl) missingKeys.push("NEXT_PUBLIC_SUPABASE_URL");
  if (!supabasePublishableKey) missingKeys.push("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
  if (!appUrl) missingKeys.push("NEXT_PUBLIC_APP_URL");
  if (missingKeys.length) throw new Error(missing(missingKeys));

  return {
    supabaseUrl: supabaseUrl!,
    supabasePublishableKey: supabasePublishableKey!,
    appUrl: appUrl!,
  };
}

export function requireServerEnv(): ServerEnv {
  if (typeof window !== "undefined") {
    throw new Error("requireServerEnv() must never be called in the browser");
  }
  const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  const missingKeys: string[] = [];
  if (!supabaseServiceRoleKey) missingKeys.push("SUPABASE_SERVICE_ROLE_KEY");
  if (missingKeys.length) throw new Error(missing(missingKeys));

  // DATABASE_URL is intentionally not required here — it is a CLI/migration
  // concern (see docs/database.md), not a runtime one.
  return { supabaseServiceRoleKey: supabaseServiceRoleKey! };
}
