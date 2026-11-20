import { resolveSupabaseConfiguration } from "./resolve-configuration";

export { resolveSupabaseConfiguration };

const configuration = resolveSupabaseConfiguration({
  VITE_SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL,
  VITE_SUPABASE_PUBLISHABLE_KEY: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  VITE_SUPABASE_ANON_KEY: import.meta.env.VITE_SUPABASE_ANON_KEY,
});
export const resolvedSupabaseUrl = configuration.url;
export const resolvedSupabasePublishableKey = configuration.key;
export const isSupabaseConfigured = Boolean(configuration.url && configuration.key);
