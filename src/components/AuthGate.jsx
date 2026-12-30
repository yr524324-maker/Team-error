import { createContext, useContext, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Eye, KeyRound, Loader2, LogOut, Mail, Shield, ShieldCheck, UserPlus } from 'lucide-react';
import PublicShowcase from './PublicShowcase.jsx';
import { isBackendConfigured, supabase } from '../services/supabaseClient.js';

// ---------------------------------------------------------------------------
// TEAMERROR access gate.
//
// Demo mode (no Supabase keys): site opens freely with the role switcher.
// Secure mode (Supabase configured):
//   1. Login popup at the start — Google, email magic link, or
//      email + password.
//   2. Security code screen — only people the Leader gave the code to can
//      enter. The code is checked on the server (hashed in the database),
//      and the Leader can change it anytime from the Access panel.
//   3. Roles — leader / officer / member. Only role holders can make
//      changes; enforced again by Row Level Security in the database.
// ---------------------------------------------------------------------------

const GOOGLE_ENABLED = import.meta.env.VITE_GOOGLE_AUTH === '1';

const AuthContext = createContext({
  authEnabled: false,
  user: null,
  profile: null,
  signOut: () => {},
});

export const useAuth = () => useContext(AuthContext);

function GateShell({ children }) {
  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="aurora" aria-hidden="true">
        <div className="orb left-[8%] top-[-6rem] h-80 w-80 bg-cyan-400/30" />
        <div className="orb right-[6%] top-[10%] h-72 w-72 bg-violet-500/30" style={{ animationDelay: '-6s' }} />
      </div>
      <motion.div
        initial={{ opacity: 0, y: 28, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="glass w-full max-w-md border-cyan-300/25 p-6 shadow-glowCyan sm:p-8"
        role="dialog"
        aria-modal="true"
        aria-label="TEAMERROR login"
      >
        <div className="mb-5 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400 to-violet-600 shadow-glowCyan">
            <Shield className="h-8 w-8 text-white" />
          </div>
          <h1 className="font-display text-3xl font-bold tracking-wide">
            TEAM<span className="text-gradient">ERROR</span>
          </h1>
          <p className="mt-1 text-sm text-zinc-400">Guild members login karo — ya bina login guild dekho.</p>
        </div>
        {children}
      </motion.div>
    </div>
  );
}

export default function AuthGate({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(isBackendConfigured);
  const [mode, setMode] = useState('signin'); // signin | signup
  const [form, setForm] = useState({ email: '', password: '', ign: '', code: '', uid: '', rank: 'Heroic' });
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);
  const [publicMode, setPublicMode] = useState(false);

  const loadProfile = async (authUser) => {
    if (!authUser) {
      setProfile(null);
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', authUser.id)
      .maybeSingle();
    setProfile(data || null);
    setLoading(false);
  };

  useEffect(() => {
    if (!isBackendConfigured) return undefined;
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user || null);
      loadProfile(data.session?.user || null);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user || null);
      loadProfile(session?.user || null);
    });
    return () => listener.subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!isBackendConfigured) {
    return <AuthContext.Provider value={{ authEnabled: false, user: null, profile: null, signOut: () => {} }}>{children}</AuthContext.Provider>;
  }

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
  };

  const run = async (fn) => {
    setError('');
    setInfo('');
    setBusy(true);
    try {
      await fn();
    } catch (err) {
      setError(err.message || 'Something went wrong. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const googleSignIn = () =>
    run(async () => {
      const isNative = window.Capacitor?.isNativePlatform?.();
      if (isNative) {
        // Google blocks OAuth inside WebViews: open system browser and
        // come back through the app deep link.
        const { data, error: err } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: { redirectTo: 'com.teamerror.guild://auth-callback', skipBrowserRedirect: true },
        });
        if (err) throw err;
        const { Browser } = await import('@capacitor/browser');
        await Browser.open({ url: data.url });
        return;
      }
      const { error: err } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.origin },
      });
      if (err) throw err;
    });

  const emailPassword = (e) => {
    e.preventDefault();
    run(async () => {
      const fn = mode === 'signup' ? 'signUp' : 'signInWithPassword';
      const { data, error: err } = await supabase.auth[fn]({
        email: form.email.trim(),
        password: form.password,
      });
      if (err) throw err;
      if (mode === 'signup' && !data.session) {
        setInfo('Account created. Check your email to confirm, then sign in.');
      }
    });
  };

  const magicLink = () =>
    run(async () => {
      if (!form.email.trim()) throw new Error('Enter your email first, then tap the magic link button.');
      const { error: err } = await supabase.auth.signInWithOtp({
        email: form.email.trim(),
        options: { emailRedirectTo: window.location.origin },
      });
      if (err) throw err;
      setInfo('Login link sent. Open your email and tap the link to enter TEAMERROR.');
    });

  const claimAccess = (e) => {
    e.preventDefault();
    run(async () => {
      const { data, error: err } = await supabase.rpc('claim_access', {
        p_code: form.code.trim(),
        p_ign: form.ign.trim(),
      });
      if (err) throw new Error(err.message.replace(/^.*?: /, ''));
      setProfile(data);
    });
  };

  const joinRoster = (e) => {
    e.preventDefault();
    run(async () => {
      const ign = form.ign.trim();
      const uidValue = form.uid.trim();
      if (ign.length < 2) throw new Error('Enter your in-game name.');
      if (!/^\d{5,15}$/.test(uidValue)) throw new Error('UID must be 5 to 15 digits. Check your Free Fire profile.');
      const { data, error: err } = await supabase.rpc('join_roster', {
        p_ign: ign,
        p_uid: uidValue,
        p_rank: form.rank,
      });
      if (err) throw new Error(err.message.replace(/^.*?: /, ''));
      setProfile(data);
    });
  };

  const publicButton = (
    <button type="button" onClick={() => setPublicMode(true)}
      className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-cyan-300/40 bg-cyan-400/10 px-4 py-3 text-sm font-bold text-cyan-200 transition hover:bg-cyan-400/20 active:scale-[0.98]">
      <Eye className="h-4 w-4" /> 👀 Bina login dekho — Public Guild Page
    </button>
  );

  if (publicMode && !profile?.approved) {
    return <PublicShowcase onMemberLogin={() => setPublicMode(false)} />;
  }

  if (loading) {
    return (
      <GateShell>
        <p className="flex items-center justify-center gap-2 py-6 text-sm text-zinc-400">
          <Loader2 className="h-5 w-5 animate-spin text-cyan-300" /> Checking your login…
        </p>
      </GateShell>
    );
  }

  // Step 1: login popup (Google / email)
  if (!user) {
    return (
      <GateShell>
        {GOOGLE_ENABLED && (
        <button
          type="button"
          onClick={googleSignIn}
          disabled={busy}
          className="flex w-full items-center justify-center gap-3 rounded-xl bg-white px-4 py-3 text-sm font-bold text-zinc-900 transition hover:bg-zinc-100 active:scale-[0.98] disabled:opacity-60"
        >
          <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M23.5 12.3c0-.9-.1-1.5-.3-2.2H12v4.3h6.5c-.1 1.1-.8 2.7-2.4 3.8l3.7 2.9c2.3-2.1 3.7-5.1 3.7-8.8z" />
            <path fill="#34A853" d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.7-2.9c-1 .7-2.4 1.2-4.2 1.2-3.2 0-5.9-2.1-6.8-5L1.3 17.3C3.3 21.3 7.3 24 12 24z" />
            <path fill="#FBBC05" d="M5.2 14.4c-.2-.7-.4-1.5-.4-2.4s.1-1.7.4-2.4L1.3 6.7C.5 8.3 0 10.1 0 12s.5 3.7 1.3 5.3l3.9-2.9z" />
            <path fill="#EA4335" d="M12 4.7c1.8 0 3 .8 3.7 1.4l3.3-3.2C17.9 1.1 15.2 0 12 0 7.3 0 3.3 2.7 1.3 6.7l3.9 2.9c.9-2.8 3.6-4.9 6.8-4.9z" />
          </svg>
          Continue with Google
        </button>
        )}

        {GOOGLE_ENABLED && (
          <div className="my-5 flex items-center gap-3 text-[11px] font-bold uppercase tracking-widest text-zinc-500">
            <span className="h-px flex-1 bg-white/10" /> or with email <span className="h-px flex-1 bg-white/10" />
          </div>
        )}

        <form onSubmit={emailPassword} className="space-y-3">
          <div>
            <label className="label" htmlFor="auth-email">Email</label>
            <input
              id="auth-email"
              className="input"
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div>
            <label className="label" htmlFor="auth-password">Password</label>
            <input
              id="auth-password"
              className="input"
              type="password"
              required
              minLength={6}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              placeholder="••••••••"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </div>
          {error && <p role="alert" className="rounded-xl border border-rose-300/40 bg-rose-400/10 px-3.5 py-2.5 text-sm text-rose-200">{error}</p>}
          {info && <p className="rounded-xl border border-emerald-300/40 bg-emerald-400/10 px-3.5 py-2.5 text-sm text-emerald-200">{info}</p>}
          <button type="submit" disabled={busy} className="btn-primary w-full">
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {mode === 'signup' ? 'Create account' : 'Sign in'}
          </button>
        </form>

        <button type="button" onClick={magicLink} disabled={busy} className="btn-ghost mt-3 w-full">
          <Mail className="h-4 w-4" /> Email me a login link instead
        </button>
        {publicButton}

        <p className="mt-4 text-center text-sm text-zinc-500">
          {mode === 'signin' ? 'New here?' : 'Already have an account?'}{' '}
          <button
            type="button"
            className="font-bold text-cyan-300 hover:text-cyan-200"
            onClick={() => setMode(mode === 'signin' ? 'signup' : 'signin')}
          >
            {mode === 'signin' ? 'Create account' : 'Sign in'}
          </button>
        </p>
        <p className="mt-3 text-center text-xs leading-relaxed text-zinc-600">
          After login you will need the guild security code from the Leader to enter.
        </p>
      </GateShell>
    );
  }

  // Step 2: security code — only people the Leader gave the code to get in
  if (!profile?.approved) {
    return (
      <GateShell>
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-amber-300/30 bg-amber-400/[0.07] px-3.5 py-2.5 text-sm text-amber-100">
          <KeyRound className="h-4 w-4 shrink-0 text-amber-300" />
          Signed in as <strong className="truncate">{user.email}</strong>
        </div>
        <p className="text-sm leading-relaxed text-zinc-400">
          Enter the <strong className="text-zinc-200">guild security code</strong> given by the Leader.
          Without the code, nobody can enter or see anything inside TEAMERROR.
        </p>
        <form onSubmit={claimAccess} className="mt-4 space-y-3">
          <div>
            <label className="label" htmlFor="claim-ign">Your in-game name (IGN)</label>
            <input
              id="claim-ign"
              className="input"
              placeholder="e.g. ShadowX"
              maxLength={24}
              value={form.ign}
              onChange={(e) => setForm({ ...form, ign: e.target.value })}
            />
          </div>
          <div>
            <label className="label" htmlFor="claim-code">Security code</label>
            <input
              id="claim-code"
              className="input text-center font-display text-lg font-bold tracking-[0.3em]"
              placeholder="••••••"
              required
              autoComplete="off"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
            />
          </div>
          {error && <p role="alert" className="rounded-xl border border-rose-300/40 bg-rose-400/10 px-3.5 py-2.5 text-sm text-rose-200">{error}</p>}
          <button type="submit" disabled={busy} className="btn-primary w-full">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
            Enter TEAMERROR
          </button>
        </form>
        {publicButton}
        <button type="button" onClick={signOut} className="mx-auto mt-4 flex items-center gap-1.5 text-sm font-semibold text-zinc-500 hover:text-white">
          <LogOut className="h-4 w-4" /> Log out
        </button>
      </GateShell>
    );
  }

  // Step 3: name + UID popup — adds the person to the guild member list
  if (!profile.roster_id) {
    return (
      <GateShell>
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-cyan-300/30 bg-cyan-400/[0.07] px-3.5 py-2.5 text-sm text-cyan-100">
          <UserPlus className="h-4 w-4 shrink-0 text-cyan-300" />
          Welcome to TEAMERROR{profile.ign ? `, ${profile.ign}` : ''}!
        </div>
        <p className="text-sm leading-relaxed text-zinc-400">
          Enter your <strong className="text-zinc-200">in-game name</strong>,{' '}
          <strong className="text-zinc-200">Free Fire UID</strong> and{' '}
          <strong className="text-zinc-200">rank</strong>. You will be added to the
          guild member list automatically.
        </p>
        <form onSubmit={joinRoster} className="mt-4 space-y-3">
          <div>
            <label className="label" htmlFor="join-ign">In-game name (IGN)</label>
            <input
              id="join-ign"
              className="input"
              placeholder="e.g. ShadowX"
              maxLength={24}
              required
              value={form.ign || profile.ign || ''}
              onChange={(e) => setForm({ ...form, ign: e.target.value })}
            />
          </div>
          <div>
            <label className="label" htmlFor="join-uid">Free Fire UID</label>
            <input
              id="join-uid"
              className="input text-center font-display text-lg font-bold tracking-widest"
              placeholder="e.g. 5128847301"
              inputMode="numeric"
              autoComplete="off"
              required
              value={form.uid}
              onChange={(e) => setForm({ ...form, uid: e.target.value.replace(/[^0-9]/g, '') })}
            />
          </div>
          <div>
            <label className="label" htmlFor="join-rank">Your rank</label>
            <select
              id="join-rank"
              className="input"
              value={form.rank}
              onChange={(e) => setForm({ ...form, rank: e.target.value })}
            >
              {['Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond', 'Heroic', 'Grandmaster'].map((r) => (
                <option key={r} value={r} className="bg-zinc-900">{r}</option>
              ))}
            </select>
          </div>
          {error && <p role="alert" className="rounded-xl border border-rose-300/40 bg-rose-400/10 px-3.5 py-2.5 text-sm text-rose-200">{error}</p>}
          <button type="submit" disabled={busy} className="btn-primary w-full">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
            Join member list
          </button>
        </form>
        <button type="button" onClick={signOut} className="mx-auto mt-4 flex items-center gap-1.5 text-sm font-semibold text-zinc-500 hover:text-white">
          <LogOut className="h-4 w-4" /> Log out
        </button>
      </GateShell>
    );
  }

  // Approved: enter the site with role-based access
  return (
    <AuthContext.Provider value={{ authEnabled: true, user, profile, signOut }}>
      <AnimatePresence>{children}</AnimatePresence>
    </AuthContext.Provider>
  );
}
