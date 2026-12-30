import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  Flame,
  Gift,
  Inbox,
  LifeBuoy,
  Megaphone,
  Sparkles,
  TrendingUp,
  Trophy,
  Users,
  Crown,
  Swords,
} from 'lucide-react';
import { GUILD } from '../data/mockData.js';
import { AnimatedCounter, fadeUp, timeAgo } from './ui.jsx';
import { guildCounts, myCounts, isOpenStatus, isResolvedStatus } from '../services/counts.js';
import { PERSONAL_THEMES, applyPersonalTheme, loadPersonalTheme, themeStorageKey } from '../theme.js';

function ListPopup({ title, items, onClose }) {
  const ref = useRef(null);
  useEffect(() => { ref.current.showModal(); }, []);
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => e.target === ref.current && ref.current.close()} aria-label={title}
      className="w-[min(22rem,92vw)] rounded-2xl border border-white/20 bg-panel p-0 text-zinc-200 backdrop:bg-black/70">
      <div className="p-5">
        <h2 className="font-display text-lg font-bold">{title} ({items.length})</h2>
        <ul className="mt-3 max-h-[50vh] divide-y divide-white/10 overflow-y-auto text-sm">
          {items.map((x) => <li key={x.id} className="py-2">{x.text}</li>)}
          {items.length === 0 && <li className="py-2 text-zinc-400">Nothing here yet.</li>}
        </ul>
        <button type="button" className="btn-ghost mt-4" onClick={() => ref.current.close()}>Close</button>
      </div>
    </dialog>
  );
}

function StatCard({ icon: Icon, label, value, sub, accent, index, onOpen }) {
  return (
    <motion.button type="button" onClick={onOpen} aria-haspopup="dialog" variants={fadeUp} custom={index} initial="hidden" animate="show" className="glass glass-hover cursor-pointer p-4 text-left sm:p-5">
      <div className="flex items-center justify-between">
        <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${accent}`}>
          <Icon className="h-5 w-5 text-white" />
        </span>
        {sub && <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">{sub}</span>}
      </div>
      <p className="mt-3 font-display text-3xl font-bold sm:text-4xl">
        <AnimatedCounter value={value} />
      </p>
      <p className="mt-0.5 text-sm font-medium text-zinc-400">{label}</p>
    </motion.button>
  );
}

export default function Dashboard({ role, members, tickets, announcements, currentMember, identity, userEmail, onNavigate }) {
  const problems = tickets.filter((t) => t.type === 'problem');
  const wishlist = tickets.filter((t) => t.type === 'wishlist');
  // SAME guild counts for Leader/Member, website/app (counts.js).
  const gc = guildCounts(members, tickets);
  const openProblems = gc.openProblems;
  const resolved = gc.resolved;
  const { mine: myTickets, myOpen, myResolved } = myCounts(tickets, identity || { id: currentMember.id, email: userEmail });
  const topRequested = [...wishlist].sort((a, b) => b.upvotes - a.upvotes).slice(0, 4);
  const recent = [...tickets].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 4);

  const categories = {};
  problems.forEach((t) => {
    categories[t.category] = (categories[t.category] || 0) + 1;
  });
  const maxCat = Math.max(1, ...Object.values(categories));

  const [open, setOpen] = useState(null);
  const [myTheme, setMyTheme] = useState(() => loadPersonalTheme(userEmail));
  const pickTheme = (id) => {
    setMyTheme(id);
    applyPersonalTheme(id);
    try { localStorage.setItem(themeStorageKey(userEmail), id); } catch { /* ignore */ }
  };
  const names = (list) => list.map((x) => ({ id: x.id, text: x.ign || x.title }));
  const isOpen = (t) => t.status === 'Pending' || t.status === 'In Review';
  // Same order as the four cards below.
  const lists = [members, problems.filter(isOpen), tickets.filter(isResolvedStatus), wishlist];

  // Identical four guild cards for every role/device. Personal counts
  // are shown separately below, never instead of guild counts.
  const stats = [
    { icon: Users, label: 'Total Members', value: gc.members, sub: `${gc.activeMembers} active`, accent: 'bg-gradient-to-br from-cyan-400 to-blue-600 shadow-glowCyan' },
    { icon: LifeBuoy, label: 'Open Problems', value: gc.openProblems, sub: 'needs action', accent: 'bg-gradient-to-br from-rose-400 to-red-600' },
    { icon: CheckCircle2, label: 'Resolved / Approved', value: gc.resolved, sub: 'all time', accent: 'bg-gradient-to-br from-emerald-400 to-teal-600' },
    { icon: Gift, label: 'Wishlist Requests', value: gc.wishlist, sub: `${gc.wishlistUpvotes} upvotes`, accent: 'bg-gradient-to-br from-violet-400 to-fuchsia-600 shadow-glowPurple' },
  ];

  return (
    <div className="space-y-6">
      {/* Animated hero banner */}
      <motion.section
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="beam relative overflow-hidden rounded-3xl border border-cyan-300/20 bg-gradient-to-br from-cyan-500/[0.14] via-[#12121c] to-violet-600/[0.16] p-6 sm:p-8"
      >
        <motion.div
          aria-hidden="true"
          className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-cyan-400/25 blur-3xl"
          animate={{ x: [0, -30, 0], y: [0, 24, 0] }}
          transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          aria-hidden="true"
          className="absolute -bottom-20 right-40 h-56 w-56 rounded-full bg-violet-500/25 blur-3xl"
          animate={{ x: [0, 36, 0], y: [0, -18, 0] }}
          transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
        />
        {/* Floating sparkle particles — pure CSS, visible on phone too */}
        {[...Array(12)].map((_, i) => (
          <span
            key={i}
            aria-hidden="true"
            className="hero-particle"
            style={{
              left: `${(i * 71) % 96}%`,
              top: `${(i * 37) % 82}%`,
              width: 3 + (i % 3) * 2,
              height: 3 + (i % 3) * 2,
              background: i % 2 ? 'var(--accent-a)' : 'var(--accent-b)',
              '--hdelay': `${i * 0.22}s`,
              '--hd': `${2.6 + (i % 5) * 0.7}s`,
            }}
          />
        ))}
        <div className="hero-shine" aria-hidden="true" />
        <div className="relative">
          <p className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/30 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-cyan-200">
            <Sparkles className="h-3.5 w-3.5" /> {GUILD.tag} · {GUILD.region} · Guild Level {GUILD.level}
          </p>
          <h1 className="mt-4 max-w-2xl font-display text-3xl font-bold leading-tight sm:text-5xl">
            {role === 'Leader' ? (
              <>Command centre, <span className="text-gradient">Leader.</span></>
            ) : (
              <>Welcome back, <span className="text-gradient">{currentMember.ign}.</span></>
            )}
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-zinc-300 sm:text-base">
            {GUILD.motto}{' '}
            {role === 'Leader'
              ? `${openProblems} open problem${openProblems === 1 ? '' : 's'} waiting in your inbox.`
              : `Welcome to ${GUILD.name}! Rank ${currentMember.rank || '—'} · UID ${currentMember.uid || '—'}. Koi problem ho to Raise a Problem se bhejo, Leader reply karega.`}
          </p>
          <p className="mt-3 flex flex-wrap items-center gap-2 text-xs font-bold text-zinc-200">
            <span className="rounded-full border border-white/20 bg-black/40 px-3 py-1">👥 {members.length} Members</span>
            <span className="rounded-full border border-white/20 bg-black/40 px-3 py-1">🏆 Guild Level {GUILD.level}</span>
            <span className="rounded-full border border-white/20 bg-black/40 px-3 py-1">🆘 {openProblems} Open Problems</span>
            <span className="rounded-full border border-white/20 bg-black/40 px-3 py-1">✅ {resolved} Solved</span>
            <span className="rounded-full border border-amber-300/40 bg-amber-400/10 px-3 py-1 text-amber-200">⚡ Live connected</span>
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            {role === 'Leader' ? (
              <>
                <button onClick={() => onNavigate('inbox')} className="btn-primary">
                  <Inbox className="h-4 w-4" /> Open Admin Inbox
                </button>
                <button onClick={() => onNavigate('roster')} className="btn-ghost">
                  <Users className="h-4 w-4" /> Member Roster
                </button>
              </>
            ) : (
              <>
                <button onClick={() => onNavigate('problem')} className="btn-primary">
                  <LifeBuoy className="h-4 w-4" /> Raise a Problem
                </button>
                <button onClick={() => onNavigate('board')} className="btn-ghost">
                  <Megaphone className="h-4 w-4" /> Guild Board
                </button>
                <button onClick={() => onNavigate('wishlist')} className="btn-ghost">
                  <Gift className="h-4 w-4" /> Wishlist
                </button>
              </>
            )}
          </div>
        </div>
      </motion.section>

      {/* Animated marquee strip */}
      <div className="marquee-wrap mt-4" aria-hidden="true">
        <div className="marquee-track">
          {[0, 1].map((copy) => (
            <span key={copy} className="marquee-chunk">
              {['TEAMERROR', 'BOOYAH', 'GUILD FIRST', 'HEADSHOT', 'TEAMWORK', 'NO MERCY', 'LEVEL UP', 'CHAMPIONS'].map((w) => (
                <span key={w} className="marquee-word">{w} ✦</span>
              ))}
            </span>
          ))}
        </div>
      </div>

      {role !== 'Leader' && (
        <motion.section variants={fadeUp} initial="hidden" animate="show" className="space-y-4">
          <div className="glass p-5 sm:p-6">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold sm:text-xl">
              <Flame className="h-5 w-5 text-amber-300" /> Pehli baar aaye ho? Yahan se shuru karo 👇
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {[
                { n: '1', t: 'Apni profile dekho', d: 'Upar ⋮ menu me Profile — tumhara IGN, UID aur Rank wahan hai.' },
                { n: '2', t: 'Theme badlo', d: '⋮ menu → Theme. 10 rang hain, sirf tumhari screen badlegi.' },
                { n: '3', t: 'Problem bhejo', d: 'Koi dikkat ho to Raise a Problem — Leader/AGL reply karega.' },
              ].map((step) => (
                <div key={step.n} className="rounded-2xl border border-white/10 bg-black/25 p-4">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[var(--accent-a)] to-[var(--accent-b)] font-display text-sm font-bold text-black">{step.n}</span>
                  <p className="mt-2 font-semibold text-white">{step.t}</p>
                  <p className="mt-1 text-sm leading-relaxed text-zinc-400">{step.d}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold">
              {['Guild first 💪', 'No gali-galauj 🚫', 'Daily guild match 🎯', 'Code bahar mat do 🔒', 'Booyah always 🏆'].map((rule) => (
                <span key={rule} className="rounded-full border border-white/10 bg-white/[0.05] px-3 py-1.5 text-zinc-200">{rule}</span>
              ))}
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { view: 'problem', icon: LifeBuoy, t: 'Raise a Problem', d: 'Leader ko seedha bhejo', cls: 'from-rose-400 to-red-600' },
              { view: 'mine', icon: CheckCircle2, t: 'My Submissions', d: 'Status + reply dekho', cls: 'from-emerald-400 to-teal-600' },
              { view: 'board', icon: Megaphone, t: 'Guild Board', d: 'Announcements + polls', cls: 'from-cyan-400 to-blue-600' },
              { view: 'wishlist', icon: Gift, t: 'Wishlist', d: 'Gear / feature maango', cls: 'from-violet-400 to-fuchsia-600' },
            ].map((a) => (
              <button key={a.view} type="button" onClick={() => onNavigate(a.view)} className="glass glass-hover p-4 text-left">
                <span className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${a.cls}`}>
                  <a.icon className="h-5 w-5 text-white" />
                </span>
                <p className="mt-3 font-display font-bold text-white">{a.t}</p>
                <p className="text-sm text-zinc-400">{a.d}</p>
              </button>
            ))}
          </div>
          <div className="glass p-5">
            <h3 className="flex items-center gap-2 font-display font-bold text-white">
              <Sparkles className="h-5 w-5 text-cyan-300" /> Apni theme chuno 🎨
            </h3>
            <p className="mt-1 text-sm text-zinc-400">10 themes — sirf tumhari screen badlegi, kisi aur ki nahi. Upar ⋮ menu se bhi badal sakte ho.</p>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
              {PERSONAL_THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => pickTheme(t.id)}
                  className={`rounded-2xl border p-3 text-left transition ${myTheme === t.id ? 'border-white/70 bg-white/[0.08]' : 'border-white/10 bg-black/25 hover:border-white/30'}`}
                >
                  <span className="block h-8 rounded-lg" style={{ background: `linear-gradient(120deg, ${t.a}, ${t.b})` }} />
                  <span className="mt-2 block text-xs font-bold text-white">{t.name}{myTheme === t.id ? ' ✓' : ''}</span>
                </button>
              ))}
            </div>
          </div>

          {members.length > 0 && (
            <div className="glass p-5">
              <h3 className="flex items-center gap-2 font-display font-bold text-white">
                <Crown className="h-5 w-5 text-amber-300" /> Guild ke sitare
              </h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {members.slice(0, 8).map((m) => (
                  <span key={m.id} className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/25 py-1.5 pl-1.5 pr-3 text-sm">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[var(--accent-a)] to-[var(--accent-b)] text-[11px] font-bold text-black">
                      {(m.ign || '?').slice(0, 2).toUpperCase()}
                    </span>
                    <span className="font-semibold text-white">{m.ign}</span>
                    <span className="text-xs text-zinc-400">{m.rank || ''}</span>
                  </span>
                ))}
              </div>
              <p className="mt-3 flex items-center gap-1.5 text-sm text-zinc-400">
                <Swords className="h-4 w-4 text-cyan-300" /> Squad ready rakho — guild match me sabka saath chahiye!
              </p>
            </div>
          )}
        </motion.section>
      )}

      {/* Quick stats */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4" aria-label="Quick stats">
        {stats.map((s, i) => (
          <StatCard key={s.label} {...s} index={i} onOpen={() => setOpen(i)} />
        ))}
      </section>

      {role !== 'Leader' && (
        <p className="glass px-4 py-3 text-sm font-semibold text-zinc-300" aria-label="My submissions summary">
          Mere submissions (sirf mere, guild count se alag): <span className="text-amber-300">{myOpen} open</span> · <span className="text-emerald-300">{myResolved} resolved</span>
        </p>
      )}

      {open !== null && <ListPopup title={stats[open].label} items={names(lists[open])} onClose={() => setOpen(null)} />}

      <div className="grid gap-4 lg:grid-cols-5">
        {/* Top requested features */}
        <motion.section variants={fadeUp} custom={2} initial="hidden" animate="show" className="glass p-5 lg:col-span-3">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold">
              <Flame className="h-5 w-5 text-amber-300" /> Top Requested Features
            </h2>
            <button onClick={() => onNavigate('board')} className="flex items-center gap-1 text-xs font-bold text-cyan-300 hover:text-cyan-200">
              Guild Board <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <ul className="mt-4 space-y-3">
            {topRequested.map((t, i) => (
              <motion.li
                key={t.id}
                variants={fadeUp}
                custom={i + 2}
                initial="hidden"
                animate="show"
                className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-black/25 px-3.5 py-3 transition hover:border-violet-300/40 hover:shadow-glowPurple"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-400/15 font-display text-sm font-bold text-violet-200">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{t.title}</p>
                  <p className="text-xs text-zinc-400">{t.category} · {t.status}</p>
                </div>
                <span className="flex items-center gap-1 text-sm font-bold text-cyan-300">
                  <TrendingUp className="h-4 w-4" /> {t.upvotes}
                </span>
              </motion.li>
            ))}
            {topRequested.length === 0 && <p className="text-sm text-zinc-400">No wishlist requests yet.</p>}
          </ul>

          {/* Problem categories */}
          <h3 className="mt-6 font-display text-sm font-bold uppercase tracking-wider text-zinc-400">
            Problems by category
          </h3>
          <div className="mt-3 space-y-2.5">
            {Object.entries(categories)
              .sort((a, b) => b[1] - a[1])
              .map(([cat, count]) => (
                <div key={cat} className="flex items-center gap-3 text-xs">
                  <span className="w-36 shrink-0 truncate font-medium text-zinc-400">{cat}</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${(count / maxCat) * 100}%` }}
                      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                      className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-500"
                    />
                  </div>
                  <span className="w-5 text-right font-bold">{count}</span>
                </div>
              ))}
            {problems.length === 0 && <p className="text-sm text-zinc-400">No problems reported. Clean guild!</p>}
          </div>
        </motion.section>

        {/* Announcements + recent */}
        <div className="space-y-4 lg:col-span-2">
          <motion.section variants={fadeUp} custom={3} initial="hidden" animate="show" className="glass border-amber-300/20 p-5">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold">
              <Megaphone className="h-5 w-5 text-amber-300" /> Latest Announcement
            </h2>
            {announcements[0] ? (
              <>
                <p className="mt-3 font-semibold leading-snug">{announcements[0].title}</p>
                <p className="mt-1.5 line-clamp-3 text-sm leading-relaxed text-zinc-400">{announcements[0].body}</p>
                <p className="mt-2 text-xs text-zinc-400">
                  {announcements[0].author} · {timeAgo(announcements[0].createdAt)}
                </p>
              </>
            ) : (
              <p className="mt-3 text-sm text-zinc-400">No announcements yet.</p>
            )}
          </motion.section>

          <motion.section variants={fadeUp} custom={4} initial="hidden" animate="show" className="glass p-5">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold">
              <Trophy className="h-5 w-5 text-cyan-300" /> Recent Activity
            </h2>
            <ul className="mt-3 space-y-3">
              {recent.map((t) => (
                <li key={t.id} className="flex items-start gap-2.5 text-sm">
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${t.type === 'problem' ? 'bg-rose-400' : 'bg-violet-400'}`} />
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-zinc-200">{t.title}</span>
                    <span className="text-xs text-zinc-400">
                      {t.type === 'problem' ? 'Problem' : 'Wishlist'} · {t.status} · {timeAgo(t.createdAt)}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </motion.section>
        </div>
      </div>
    </div>
  );
}
