import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Ban, CheckCircle2, KeyRound, Loader2, ShieldCheck, Users } from 'lucide-react';
import { isBackendConfigured, supabase } from '../services/supabaseClient.js';
import { useAuth } from './AuthGate.jsx';
import { Avatar, EmptyState, fadeUp } from './ui.jsx';

// Leader-only panel: who can enter TEAMERROR, their roles, and the
// guild security code (changeable anytime — old code stops working).
export default function AccessManager() {
  const { authEnabled, profile } = useAuth();
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [newCode, setNewCode] = useState('');
  const [confirmCode, setConfirmCode] = useState('');

  const load = useCallback(async () => {
    if (!isBackendConfigured) {
      setLoading(false);
      return;
    }
    const { data, error: err } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: true });
    if (err) setError(err.message);
    else setProfiles(data || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (!authEnabled) {
    return (
      <EmptyState
        icon={ShieldCheck}
        title="Security is not switched on yet"
        hint="Connect Supabase (see README: run supabase/schema.sql, add the two VITE_SUPABASE keys in Vercel, redeploy). Then this panel controls who can enter TEAMERROR, their roles, and the security code."
      />
    );
  }

  if (profile?.role !== 'leader') {
    return (
      <EmptyState
        icon={ShieldCheck}
        title="Leader only"
        hint="Only the Guild Leader can manage access, roles and the security code."
      />
    );
  }

  const updateProfile = async (id, patch, message) => {
    setError('');
    const { error: err } = await supabase.from('profiles').update(patch).eq('id', id);
    if (err) return setError(err.message);
    setToast(message);
    load();
  };

  const changeCode = async (e) => {
    e.preventDefault();
    setError('');
    setToast('');
    if (newCode.trim().length < 6) return setError('Security code must be at least 6 characters.');
    if (newCode !== confirmCode) return setError('Both code fields must match.');
    const { error: err } = await supabase.rpc('set_security_code', { p_new_code: newCode.trim() });
    if (err) return setError(err.message);
    setNewCode('');
    setConfirmCode('');
    setToast('Security code changed. The old code no longer works — share the new code only with guild members.');
  };

  return (
    <div className="space-y-4">
      <motion.div variants={fadeUp} initial="hidden" animate="show">
        <h2 className="flex items-center gap-2 font-display text-2xl font-bold">
          <ShieldCheck className="h-6 w-6 text-amber-300" /> Access &amp; Security
        </h2>
        <p className="mt-1 text-sm text-zinc-400">
          Only approved people can enter and see TEAMERROR. Roles: Leader = full + Premium. Acting Guild Leader = reply on messages + Premium. Officer = Premium + personal theme colour only. Member = problem raise + apni theme.
        </p>
      </motion.div>

      {error && (
        <p role="alert" className="rounded-xl border border-rose-300/40 bg-rose-400/10 px-3.5 py-2.5 text-sm text-rose-200">{error}</p>
      )}
      {toast && (
        <p className="flex items-center gap-2 rounded-xl border border-emerald-300/40 bg-emerald-400/10 px-3.5 py-2.5 text-sm text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {toast}
        </p>
      )}

      {/* Change security code */}
      <motion.form
        variants={fadeUp}
        custom={1}
        initial="hidden"
        animate="show"
        onSubmit={changeCode}
        className="glass border-amber-300/25 p-5"
      >
        <h3 className="flex items-center gap-2 font-display text-lg font-bold">
          <KeyRound className="h-5 w-5 text-amber-300" /> Guild security code
        </h3>
        <p className="mt-1 text-sm text-zinc-400">
          New members need this code after login to enter. Change it anytime — for example when
          someone leaves the guild. People already approved stay in unless you revoke them below.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div>
            <label className="label" htmlFor="new-code">New code</label>
            <input id="new-code" className="input" autoComplete="off" placeholder="Min. 6 characters"
              value={newCode} onChange={(e) => setNewCode(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="confirm-code">Type it again</label>
            <input id="confirm-code" className="input" autoComplete="off" placeholder="Repeat new code"
              value={confirmCode} onChange={(e) => setConfirmCode(e.target.value)} />
          </div>
          <div className="flex items-end">
            <button type="submit" className="btn-primary w-full">Change code</button>
          </div>
        </div>
      </motion.form>

      {/* People with accounts */}
      <motion.section variants={fadeUp} custom={2} initial="hidden" animate="show" className="glass overflow-hidden">
        <h3 className="flex items-center gap-2 border-b border-white/10 px-5 py-4 font-display text-lg font-bold">
          <Users className="h-5 w-5 text-cyan-300" /> People &amp; roles
          <span className="text-sm font-medium text-zinc-500">
            {profiles.filter((p) => p.approved).length} approved · {profiles.length} signed up
          </span>
        </h3>
        {loading ? (
          <p className="flex items-center gap-2 px-5 py-8 text-sm text-zinc-400">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading people…
          </p>
        ) : (
          <ul className="divide-y divide-white/[0.05]">
            {profiles.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5 transition hover:bg-cyan-400/[0.04]">
                <Avatar name={p.ign || p.email} size="h-9 w-9 text-xs" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{p.ign || 'No IGN yet'}</p>
                  <p className="truncate text-xs text-zinc-500">{p.email}</p>
                </div>
                <span className={`chip ${p.approved ? 'border-emerald-300/40 bg-emerald-400/10 text-emerald-300' : 'border-rose-300/40 bg-rose-400/10 text-rose-300'}`}>
                  {p.approved ? 'Can enter' : 'Blocked'}
                </span>
                <select
                  value={p.role}
                  disabled={p.id === profile.id}
                  onChange={(e) => updateProfile(p.id, { role: e.target.value }, `${p.email} is now ${e.target.value}.`)}
                  aria-label={`Role for ${p.email}`}
                  className="input !w-auto !py-1.5 text-sm font-semibold"
                >
                  <option value="member" className="bg-zinc-900">Member (problem + theme)</option>
                  <option value="officer" className="bg-zinc-900">Officer (Premium + personal theme)</option>
                        <option value="acting" className="bg-zinc-900">Acting Guild Leader (reply + Premium)</option>
                  <option value="leader" className="bg-zinc-900">Guild Leader (full + Premium)</option>
                </select>
                {p.id !== profile.id && (
                  <button
                    type="button"
                    onClick={() =>
                      updateProfile(
                        p.id,
                        { approved: !p.approved },
                        p.approved ? `${p.email} can no longer enter.` : `${p.email} approved — they can enter now.`,
                      )
                    }
                    className={`btn-ghost !px-3 !py-1.5 text-xs ${p.approved ? 'hover:!border-rose-300/50 hover:!text-rose-200' : ''}`}
                  >
                    {p.approved ? <><Ban className="h-3.5 w-3.5" /> Revoke</> : <><CheckCircle2 className="h-3.5 w-3.5" /> Approve</>}
                  </button>
                )}
              </li>
            ))}
            {profiles.length === 0 && (
              <li className="px-5 py-8 text-sm text-zinc-500">
                Nobody has signed up yet. Share the site link and security code with your guild.
              </li>
            )}
          </ul>
        )}
      </motion.section>
    </div>
  );
}
