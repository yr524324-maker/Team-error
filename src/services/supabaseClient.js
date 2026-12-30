import { createClient } from '@supabase/supabase-js';

// Set in .env (local) or Vercel -> Project -> Settings -> Environment Variables.
// The publishable / anon key is safe in a browser app: Row Level Security
// (supabase/schema.sql) is what protects the data. NEVER use service_role here.
const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isBackendConfigured = Boolean(url && anonKey);

export const supabase = isBackendConfigured ? createClient(url, anonKey) : null;

// Native Google login returns through com.teamerror.guild://auth-callback
// (system browser -> deep link). Exchange the tokens/code for a session,
// otherwise the app reopens still logged out.
if (supabase && typeof window !== 'undefined' && window.Capacitor?.isNativePlatform?.()) {
  import('@capacitor/app')
    .then(({ App }) =>
      App.addListener('appUrlOpen', async ({ url: openedUrl }) => {
        try {
          if (!openedUrl?.startsWith('com.teamerror.guild://auth-callback')) return;
          const parsed = new URL(openedUrl);
          const hash = new URLSearchParams(parsed.hash.replace(/^#/, ''));
          const accessToken = hash.get('access_token');
          const refreshToken = hash.get('refresh_token');
          const code = parsed.searchParams.get('code');
          if (accessToken && refreshToken) {
            await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
          } else if (code) {
            await supabase.auth.exchangeCodeForSession(code);
          }
        } catch {
          // Login screen stays up; user can retry or use email/password.
        }
      }),
    )
    .catch(() => {});
}
