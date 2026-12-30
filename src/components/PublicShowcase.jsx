import { useEffect, useState } from 'react';
import { Crown, Download, Eye, Lock, Megaphone, RefreshCw, Shield, Sparkles, Trophy, Users } from 'lucide-react';
import { supabase, isBackendConfigured } from '../services/supabaseClient.js';
import { PERSONAL_THEMES, applyPersonalTheme } from '../theme.js';
import { GUILD } from '../data/mockData.js';

// Public showcase: anyone (subscribers, visitors) can SEE the guild without
// login. Only safe fields are ever shown — IGN, role, rank, status and
// announcements. UID, email, problems/tickets and profiles are never here.
// Data comes from the restricted public_showcase() RPC; until that SQL is
// run live, a safe snapshot shows instead (no crash, no leak).
const SAFE_SNAPSHOT = {
  members: [
    { ign: 'ErrorPrime', role: 'Leader', rank: 'Heroic', status: 'Active' },
    { ign: 'TE GHOST !!!', role: 'Acting Guild Leader', rank: 'Heroic', status: 'Active' },
    { ign: 'TE ELVIN !!', role: 'Officer', rank: 'Heroic', status: 'Active' },
    { ign: 'TE NINJA', role: 'Officer', rank: 'Heroic', status: 'Active' },
    { ign: 'TE PLUZ', role: 'Member', rank: 'Diamond', status: 'Active' },
  ],
  announcements: [],
};

export default function PublicShowcase({ onMemberLogin }) {
  const [data, setData] = useState(SAFE_SNAPSHOT);
  const [live, setLive] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [theme, setTheme] = useState('aurora');

  const load = async () => {
    if (!isBackendConfigured || !supabase) return;
    setRefreshing(true);
    try {
      const { data: rpc, error } = await supabase.rpc('public_showcase');
      if (!error && rpc && Array.isArray(rpc.members)) {
        // Defence in depth: strip anything beyond safe fields client-side too.
        setData({
          members: rpc.members.map((m) => ({ ign: m.ign, role: m.role, rank: m.rank, status: m.status })),
          announcements: (rpc.announcements || []).map((a) => ({ title: a.title, body: a.body, author: a.author, pinned: a.pinned })),
        });
        setLive(true);
      }
    } catch { /* snapshot stays */ } finally { setRefreshing(false); }
  };

  useEffect(() => { load(); }, []);

  return (
    <div className="min-h-screen">
      <div className="aurora" aria-hidden="true">
        <div className="orb left-[8%] top-[-6rem] h-80 w-80" style={{ background: 'var(--accent-a)', opacity: 0.28 }} />
        <div className="orb right-[6%] top-[10%] h-72 w-72" style={{ background: 'var(--accent-b)', opacity: 0.28 }} />
      </div>
      <div className="anim-fx" aria-hidden="true" />
      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#0a0a0f]/95">
        <div className="mx-auto flex max-w-5xl items-center gap-2 px-3 py-3 sm:px-6">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-violet-600">
            <Shield className="h-5 w-5 text-white" />
          </div>
          <span className="font-display text-sm font-bold tracking-wide sm:text-base">TEAM<span className="text-gradient">ERROR</span></span>
          <span className="chip border-cyan-300/40 bg-cyan-400/10 text-cyan-300"><Eye className="h-3 w-3" /> Public</span>
          <div className="ml-auto flex items-center gap-1.5">
            <button type="button" onClick={load} disabled={refreshing} aria-label="Refresh" title="Refresh"
              className="inline-flex items-center justify-center rounded-xl border border-white/25 bg-[#151522] px-2.5 py-2 text-white active:scale-[0.98] disabled:opacity-70">
              <RefreshCw className={`h-4 w-4 text-cyan-300 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
            <button type="button" onClick={onMemberLogin} className="btn-primary !px-3 !py-2 text-sm">
              <Lock className="h-4 w-4" /> Member Login
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 pb-16 pt-6 sm:px-6">
        <section className="relative overflow-hidden rounded-3xl border border-cyan-300/20 bg-gradient-to-br from-cyan-500/[0.14] via-[#12121c] to-violet-600/[0.16] p-6 sm:p-8">
          {[...Array(12)].map((_, i) => (
            <span key={i} aria-hidden="true" className="hero-particle" style={{
              left: `${(i * 71) % 96}%`, top: `${(i * 37) % 82}%`,
              width: 3 + (i % 3) * 2, height: 3 + (i % 3) * 2,
              background: i % 2 ? 'var(--accent-a)' : 'var(--accent-b)',
              '--hdelay': `${i * 0.22}s`, '--hd': `${2.6 + (i % 5) * 0.7}s`,
            }} />
          ))}
          <p className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/30 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-cyan-200">
            <Sparkles className="h-3.5 w-3.5" /> {GUILD.tag} · {GUILD.region} · Guild Level {GUILD.level}
          </p>
          <h1 className="mt-4 font-display text-3xl font-black leading-tight text-white sm:text-5xl">
            TEAM<span className="text-gradient">ERROR</span> Guild
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-zinc-300 sm:text-base">
            {GUILD.motto} Subscribers aur doston ke liye guild ka public page — members, announcements aur themes dekho.
            Andar ki cheezein (problems, replies) sirf guild members ke liye hain.
          </p>
          <p className="mt-3 flex flex-wrap gap-2 text-xs font-bold text-zinc-200">
            <span className="rounded-full border border-white/20 bg-black/40 px-3 py-1">👥 {data.members.length} Members</span>
            <span className="rounded-full border border-white/20 bg-black/40 px-3 py-1">🏆 Level {GUILD.level}</span>
            <span className="rounded-full border border-emerald-300/40 bg-emerald-400/10 px-3 py-1 text-emerald-200">🟢 {data.members.filter((m) => m.status === 'Active').length} Active</span>
            <span className="rounded-full border border-white/20 bg-black/40 px-3 py-1">📣 {data.announcements.length} Announcements</span>
            <span className="rounded-full border border-amber-300/40 bg-amber-400/10 px-3 py-1 text-amber-200">{live ? '⚡ Live data' : '👀 Public preview'}</span>
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <a href="https://errorhere.vercel.app/TEAMERROR.apk" className="btn-primary">
              <Download className="h-4 w-4" /> App Download Karo
            </a>
            <button type="button" onClick={onMemberLogin} className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-[#151522] px-4 py-2.5 text-sm font-bold text-white active:scale-[0.98]">
              <Lock className="h-4 w-4 text-amber-300" /> Guild Member? Login Karo
            </button>
          </div>
        </section>

        <section className="glass p-5 sm:p-6" aria-label="Guild members">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
            <Users className="h-5 w-5 text-cyan-300" /> Guild Members
            <span className="ml-auto text-xs font-semibold text-zinc-400">Sirf dekh sakte ho — UID/private info hidden hai 🔒</span>
          </h2>
          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            {data.members.map((m) => (
              <div key={m.ign} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-black/30 px-4 py-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[var(--accent-a)] to-[var(--accent-b)] text-xs font-black text-black">
                  {(m.ign || '?').slice(0, 2).toUpperCase()}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 truncate font-bold text-white">
                    {m.ign}
                    {m.role === 'Leader' && <Crown className="h-4 w-4 shrink-0 text-amber-300" />}
                  </span>
                  <span className="block text-xs text-zinc-400">{m.role} · {m.rank || ''}</span>
                </span>
                <span className={`chip ${m.status === 'Active' ? 'border-emerald-300/40 bg-emerald-400/10 text-emerald-300' : 'border-zinc-500/40 bg-zinc-500/10 text-zinc-400'}`}>{m.status}</span>
              </div>
            ))}
            {data.members.length === 0 && <p className="text-sm text-zinc-400">Members jald hi yahan dikhenge.</p>}
          </div>
        </section>

        {data.members.length > 0 && (
          <section className="glass border-amber-300/20 p-5 sm:p-6" aria-label="Guild stars spotlight">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
              <Crown className="h-5 w-5 text-amber-300" /> Guild ke Sitare ⭐
            </h2>
            <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
              {data.members.slice(0, 3).map((m, i) => (
                <div key={m.ign} className="rounded-2xl border border-amber-300/25 bg-gradient-to-br from-amber-400/[0.12] to-transparent px-4 py-4 text-center">
                  <p className="text-2xl" aria-hidden="true">{['🥇', '🥈', '🥉'][i]}</p>
                  <p className="mt-1 truncate font-display font-bold text-white">{m.ign}</p>
                  <p className="text-xs font-semibold text-amber-200">{m.role} · {m.rank || ''}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="glass border-amber-300/20 p-5 sm:p-6" aria-label="Announcements">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
            <Megaphone className="h-5 w-5 text-amber-300" /> Announcements
          </h2>
          {data.announcements.length === 0 ? (
            <p className="mt-3 text-sm text-zinc-400">Abhi koi public announcement nahi hai. Guild match aur tournament ki khabar yahi milegi! 🏆</p>
          ) : data.announcements.map((a, i) => (
            <article key={i} className="mt-3 rounded-2xl border border-white/10 bg-black/30 px-4 py-3">
              <h3 className="font-bold text-white">{a.pinned ? '📌 ' : ''}{a.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-zinc-300">{a.body}</p>
              <p className="mt-1.5 text-xs text-zinc-500">{a.author}</p>
            </article>
          ))}
        </section>

        <section className="glass p-5 sm:p-6" aria-label="Themes preview">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
            <Sparkles className="h-5 w-5 text-violet-300" /> Themes Preview 🎨
          </h2>
          <p className="mt-1 text-sm text-zinc-400">Tap karke dekho — app me har member apni personal theme laga sakta hai, sirf apni screen par.</p>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
            {PERSONAL_THEMES.map((t) => (
              <button key={t.id} type="button" aria-pressed={theme === t.id}
                onClick={() => { setTheme(t.id); applyPersonalTheme(t.id); }}
                className={`rounded-2xl border p-3 text-left ${theme === t.id ? 'border-white/70 bg-white/[0.08]' : 'border-white/10 bg-black/30'}`}>
                <span className="block h-8 rounded-lg" style={{ background: `linear-gradient(120deg, ${t.a}, ${t.b})` }} />
                <span className="mt-2 block text-xs font-bold text-white">{t.name}{theme === t.id ? ' ✓' : ''}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="glass p-5 text-center sm:p-6">
          <Trophy className="mx-auto h-8 w-8 text-amber-300" />
          <h2 className="mt-2 font-display text-lg font-bold text-white">Guild join karna hai?</h2>
          <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-zinc-400">
            App download karo, phir Leader se guild security code lo — code ke bina andar entry nahi milti, yahi hamari security hai. 🔒
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <a href="https://errorhere.vercel.app/TEAMERROR.apk" className="btn-primary"><Download className="h-4 w-4" /> TEAMERROR App</a>
            <button type="button" onClick={onMemberLogin} className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-[#151522] px-4 py-2.5 text-sm font-bold text-white active:scale-[0.98]">
              <Lock className="h-4 w-4 text-amber-300" /> Member Login
            </button>
          </div>
        </section>

        <footer className="pb-4 pt-2 text-center text-xs leading-relaxed text-zinc-500">
          <p className="font-bold text-zinc-300">Developed by YASH RAJPUT</p>
          <p>Ye app Yash Rajput ne banayi hai.</p>
          <p>Contact: <a href="mailto:yashrajput6989@gmail.com" className="font-semibold text-cyan-300">yashrajput6989@gmail.com</a></p>
        </footer>
      </main>
    </div>
  );
}
