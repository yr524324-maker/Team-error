import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronRight, Crown, LogOut, MoreVertical, Palette, RefreshCw, Sparkles, User, X } from 'lucide-react';
import { PERSONAL_ANIMATIONS, PERSONAL_THEMES, animationStorageKey, applyPersonalAnimation, applyPersonalTheme, loadPersonalAnimation, loadPersonalTheme, themeStorageKey } from '../theme.js';
import { useAuth } from './AuthGate.jsx';
import { Avatar } from './ui.jsx';

const ROLE_LABEL = {
  leader: 'Guild Leader',
  acting: 'Acting Guild Leader',
  officer: 'Officer',
  member: 'Member',
};

// Three-dot menu (top): Profile + Theme for EVERYONE. The theme changes
// the design only for this person on this device — nobody else's app changes.
export default function ThreeDotMenu({ authProfile, currentUser, onSignOut, onRefresh, refreshing, liveStatus }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState('menu'); // menu | profile | theme
  const [theme, setTheme] = useState('aurora');
  const [anim, setAnim] = useState('off');
  const ref = useRef(null);

  const officerPlus = ['leader', 'acting', 'officer'].includes(authProfile?.role) ||
    ['Leader', 'Acting', 'Officer'].includes(currentUser?.role);

  useEffect(() => {
    setTheme(loadPersonalTheme(user?.email));
    setAnim(loadPersonalAnimation(user?.email, officerPlus));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.email, officerPlus]);

  useEffect(() => {
    const openView = (e) => { setOpen(true); setView(e.detail || 'menu'); };
    window.addEventListener('errorhere-open-menu', openView);
    return () => window.removeEventListener('errorhere-open-menu', openView);
  }, []);

  useEffect(() => {
    const close = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
        setView('menu');
      }
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const pickAnim = (id) => {
    if (!officerPlus) return;
    setAnim(id);
    localStorage.setItem(animationStorageKey(user?.email), id);
    applyPersonalAnimation(id);
  };

  const pick = (id) => {
    setTheme(id);
    localStorage.setItem(themeStorageKey(user?.email), id);
    applyPersonalTheme(id);
  };

  const ign = authProfile?.ign || currentUser?.ign || 'Member';
  const roleLabel = authProfile
    ? ROLE_LABEL[authProfile.role] || authProfile.role
    : currentUser?.role || 'Member';

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          setView('menu');
        }}
        className="inline-flex items-center justify-center rounded-xl border border-white/30 bg-[#151522] px-2.5 py-2 text-white transition hover:border-cyan-300/60 active:scale-[0.98]"
        aria-label="More options"
        aria-haspopup="menu"
        aria-expanded={open}
        title="More options"
      >
        <MoreVertical className="h-5 w-5" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            className="absolute right-0 z-40 mt-2 max-h-[calc(100dvh-6rem)] w-[min(18rem,calc(100vw-1rem))] overflow-y-auto rounded-2xl border border-white/25 bg-[#0d0d16] p-2 shadow-2xl"
            role="menu"
          >
            {view === 'menu' && (
              <>
                <button
                  type="button"
                  onClick={() => setView('profile')}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-white/[0.06]"
                  role="menuitem"
                >
                  <Avatar name={ign} size="h-9 w-9 text-xs" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-white">{ign}</span>
                    <span className="block text-xs text-zinc-500">{roleLabel}</span>
                  </span>
                  <ChevronRight className="h-4 w-4 text-zinc-500" />
                </button>
                {authProfile && onSignOut && (
                  <button
                    type="button"
                    onClick={() => { setOpen(false); onSignOut(); }}
                    className="mt-1 flex w-full items-center gap-3 rounded-xl border border-rose-400/40 bg-rose-500/15 px-3 py-3 text-left text-sm font-bold text-rose-200 transition hover:bg-rose-500/25"
                    role="menuitem"
                  >
                    <LogOut className="h-5 w-5" /> Log out
                  </button>
                )}
                <div className="mx-2 my-1.5 border-t border-white/[0.07]" />
                <button
                  type="button"
                  disabled={refreshing}
                  onClick={() => { setOpen(false); onRefresh?.(); }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-zinc-200 transition hover:bg-white/[0.06] disabled:opacity-70"
                  role="menuitem"
                >
                  <RefreshCw className={`h-4 w-4 text-cyan-300 ${refreshing ? 'animate-spin' : ''}`} /> {refreshing ? 'Refreshing…' : 'Refresh'}
                </button>
                <button
                  type="button"
                  onClick={() => setView('profile')}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-zinc-200 transition hover:bg-white/[0.06]"
                  role="menuitem"
                >
                  <User className="h-4 w-4 text-cyan-300" /> Profile
                  <ChevronRight className="ml-auto h-4 w-4 text-zinc-500" />
                </button>
                <button
                  type="button"
                  onClick={() => setView('theme')}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-zinc-200 transition hover:bg-white/[0.06]"
                  role="menuitem"
                >
                  <Palette className="h-4 w-4 text-violet-300" /> Theme
                  <span
                    className="ml-auto h-4 w-4 rounded-full"
                    style={{
                      background: `linear-gradient(135deg, ${(PERSONAL_THEMES.find((t) => t.id === theme) || PERSONAL_THEMES[0]).a}, ${(PERSONAL_THEMES.find((t) => t.id === theme) || PERSONAL_THEMES[0]).b})`,
                    }}
                  />
                  <ChevronRight className="h-4 w-4 text-zinc-500" />
                </button>
                <button
                  type="button"
                  onClick={() => setView('animation')}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-zinc-200 transition hover:bg-white/[0.06]"
                  role="menuitem"
                >
                  <Sparkles className="h-4 w-4 text-amber-300" /> Animation
                  <span className="ml-auto inline-flex items-center gap-1 rounded-full border border-amber-300/40 bg-amber-400/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-200">
                    <Crown className="h-3 w-3" /> Officer+
                  </span>
                  <ChevronRight className="h-4 w-4 text-zinc-500" />
                </button>
                <div className="mx-2 my-1.5 border-t border-white/[0.07]" />
                <p className="flex items-center gap-2 px-3 py-2 text-xs font-bold text-zinc-400">
                  <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${liveStatus === 'live' ? 'bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.9)]' : liveStatus === 'connecting' ? 'animate-pulse bg-amber-300' : 'bg-rose-400'}`} aria-hidden="true" />
                  TEAMERROR v1.9 · {liveStatus === 'live' ? 'Live connected' : liveStatus === 'connecting' ? 'Connecting…' : liveStatus === 'demo' ? 'Demo mode' : 'Offline — internet check karo'}
                </p>
                <p className="px-3 pb-2 text-center text-[11px] leading-relaxed text-zinc-500">
                  Developed by YASH RAJPUT<br />
                  Ye app Yash Rajput ne banayi hai.<br />
                  Contact: <a href="mailto:yashrajput6989@gmail.com" className="font-semibold text-cyan-300">yashrajput6989@gmail.com</a>
                </p>
              </>
            )}

            {view === 'profile' && (
              <div className="p-2">
                <div className="flex items-center gap-3">
                  <Avatar name={ign} size="h-12 w-12 text-sm" />
                  <div className="min-w-0">
                    <p className="truncate font-display text-base font-bold text-white">{ign}</p>
                    <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">{roleLabel}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setView('menu')}
                    className="ml-auto text-zinc-500 hover:text-white"
                    aria-label="Back"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <dl className="mt-4 space-y-2 text-sm">
                  {[
                    ['UID', currentUser?.uid || '—'],
                    ['Rank', currentUser?.rank || '—'],
                    ['K/D', currentUser?.kd != null ? Number(currentUser.kd).toFixed(2) : '—'],
                    ['Status', currentUser?.status || 'Active'],
                    ['Email', authProfile?.email || user?.email || '—'],
                  ].map(([k, v]) => (
                    <div key={k} className="flex items-center justify-between gap-3 rounded-lg bg-black/25 px-3 py-2">
                      <dt className="text-xs font-bold uppercase tracking-wider text-zinc-500">{k}</dt>
                      <dd className="truncate font-semibold text-zinc-100">{v}</dd>
                    </div>
                  ))}
                </dl>
                {authProfile && onSignOut && (
                  <button
                    type="button"
                    onClick={() => { setOpen(false); onSignOut(); }}
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-rose-400/40 bg-rose-500/15 px-3 py-3 text-sm font-bold text-rose-200 transition hover:bg-rose-500/25"
                  >
                    <LogOut className="h-5 w-5" /> Log out
                  </button>
                )}
                <p className="mt-3 flex items-center justify-center gap-2 text-xs font-bold text-zinc-400">
                  <span className={`h-2.5 w-2.5 rounded-full ${liveStatus === 'live' ? 'bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.9)]' : liveStatus === 'connecting' ? 'animate-pulse bg-amber-300' : 'bg-rose-400'}`} aria-hidden="true" />
                  v1.9 · {liveStatus === 'live' ? 'Live connected' : liveStatus === 'connecting' ? 'Connecting…' : 'Offline'}
                </p>
              </div>
            )}

            {view === 'theme' && (
              <div className="p-1">
                <div className="flex items-center justify-between px-2 pt-1">
                  <p className="text-sm font-bold text-white">My theme</p>
                  <button
                    type="button"
                    onClick={() => setView('menu')}
                    className="text-zinc-500 hover:text-white"
                    aria-label="Back"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <p className="px-2 pb-2 text-[11px] leading-relaxed text-zinc-500">
                  21st.dev-style themes. Changes the design only for you — nobody else's app changes.
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {PERSONAL_THEMES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      aria-pressed={theme === t.id}
                      onClick={() => pick(t.id)}
                      className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-xs font-bold transition ${
                        theme === t.id
                          ? 'border-amber-300/70 bg-white/[0.06] text-white'
                          : 'border-white/10 text-zinc-400 hover:border-white/30 hover:text-white'
                      }`}
                    >
                      <span
                        className="h-4 w-4 shrink-0 rounded-full"
                        style={{ background: `linear-gradient(135deg, ${t.a}, ${t.b})` }}
                      />
                      <span className="flex-1 leading-tight">{t.name}</span>
                      {theme === t.id && <Check className="h-3.5 w-3.5 shrink-0 text-amber-300" />}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {view === 'animation' && (
              <div className="p-1">
                <div className="flex items-center justify-between px-2 pt-1">
                  <p className="text-sm font-bold text-white">My animation</p>
                  <button type="button" onClick={() => setView('menu')} className="text-zinc-500 hover:text-white" aria-label="Back">
                    <X className="h-4 w-4" />
                  </button>
                </div>
                {officerPlus ? (
                  <>
                    <p className="px-2 pb-2 text-[11px] leading-relaxed text-zinc-500">
                      Premium animation for Officer & above. It uses your theme colours — Theme + Animation work together, only on your screen.
                    </p>
                    <div className="anim-preview mx-1 mb-2" data-anim={anim} aria-hidden="true">
                      <span className="anim-preview-label">{(PERSONAL_ANIMATIONS.find((a) => a.id === anim) || PERSONAL_ANIMATIONS[0]).name}</span>
                    </div>
                    <div className="space-y-1.5">
                      {PERSONAL_ANIMATIONS.map((a) => (
                        <button
                          key={a.id}
                          type="button"
                          aria-pressed={anim === a.id}
                          onClick={() => pickAnim(a.id)}
                          className={`flex w-full items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition ${
                            anim === a.id
                              ? 'border-amber-300/70 bg-white/[0.06] text-white'
                              : 'border-white/10 text-zinc-400 hover:border-white/30 hover:text-white'
                          }`}
                        >
                          <Sparkles className="h-4 w-4 shrink-0 text-amber-300" />
                          <span className="flex-1">
                            <span className="block text-xs font-bold">{a.name}</span>
                            <span className="block text-[11px] text-zinc-500">{a.desc}</span>
                          </span>
                          {anim === a.id && <Check className="h-4 w-4 shrink-0 text-amber-300" />}
                        </button>
                      ))}
                    </div>
                  </>
                ) : (
                  <p className="px-2 pb-3 pt-1 text-xs leading-relaxed text-zinc-400">
                    🔒 Animated themes are a Premium feature for <b className="text-amber-200">Officer & above</b>.
                    Ask the Guild Leader for Officer access to unlock Aurora Waves, Starfall, Neon Pulse and more.
                  </p>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
